from __future__ import annotations

import json
import re
from collections import Counter
from typing import TYPE_CHECKING, Any

from langchain_core.documents import Document
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_mongodb import MongoDBAtlasVectorSearch
from pymongo import MongoClient

from app.services.rag.RagConfig import (
    RAG_TOP_K,
    get_gemini_api_key,
    get_mongodb_uri,
    get_rag_collection_name,
    get_rag_database_name,
    get_rag_index_name,
)
from app.services.rag.RagEmbeddings import embeddings
from app.services.rag.RagOutputGuardrail import (
    PracticeGuidanceGuardrailError,
    review_practice_guidance,
)
from app.services.rag.RagPrompt import SYSTEM_PROMPT

if TYPE_CHECKING:
    from app.analytics import AnalyticsResponse

WEAKEST_PHONEME_LIMIT = 3


class PracticeDataUnavailableError(ValueError):
    pass


class PracticeGuidanceCitationError(RuntimeError):
    pass


def _error_patterns(
    analytics: AnalyticsResponse,
) -> Counter[tuple[str, int, str]]:
    patterns: Counter[tuple[str, int, str]] = Counter()
    for group in analytics.groups:
        for word in group.words:
            for phoneme in word.phonemes:
                for error_type in phoneme.error_types:
                    patterns[
                        (
                            phoneme.value,
                            phoneme.position,
                            error_type,
                        )
                    ] += 1
    return patterns


def build_practice_query(analytics: AnalyticsResponse) -> tuple[str, str]:
    weakest_phonemes = sorted(
        (
            phoneme
            for phoneme in analytics.phonemes
            if phoneme.accuracy is not None
        ),
        key=lambda phoneme: phoneme.accuracy,
    )[:WEAKEST_PHONEME_LIMIT]
    if not weakest_phonemes:
        raise PracticeDataUnavailableError(
            "There are no measured phoneme targets to use for personalized guidance."
        )

    weakest_group = min(
        (group for group in analytics.groups if group.score is not None),
        key=lambda group: group.score,
        default=None,
    )
    patterns = _error_patterns(analytics)
    phoneme_summaries: list[str] = []
    for phoneme in weakest_phonemes:
        sound_patterns = [
            (pattern, count)
            for pattern, count in patterns.items()
            if pattern[0].strip("/").lower()
            == phoneme.value.strip("/").lower()
        ]
        pattern_description = (
            ", ".join(
                f"{error_type} at position {position} ({count} recorded)"
                for (_, position, error_type), count in sorted(
                    sound_patterns,
                    key=lambda item: (-item[1], item[0][1], item[0][2]),
                )
            )
            if sound_patterns
            else "no specific phoneme error flags recorded"
        )
        phoneme_summaries.append(
            f"/{phoneme.value.strip('/')}/: {phoneme.accuracy:.1f}% accuracy "
            f"across {phoneme.attempted_occurrences} attempts; "
            f"{pattern_description}"
        )

    weakest_phoneme_summary = "; ".join(phoneme_summaries)
    target_summary = f"Weakest measured phonemes: {weakest_phoneme_summary}."
    statistics = [
        target_summary,
        "Overall SODA rates: "
        + ", ".join(
            f"{error_type} {getattr(analytics.soda, error_type):.1f}%"
            for error_type in (
                "substitution",
                "omission",
                "distortion",
                "addition",
            )
        ),
    ]
    if weakest_group is not None:
        statistics.append(
            f"The lowest measured syllable group is {weakest_group.syllabus} "
            f"({weakest_group.score:.1f}% PCC)."
        )

    query = (
        "Find practical, caregiver-friendly speech practice guidance from the "
        "reviewed source documents. Prioritize targeted guidance for each of "
        f"these weakest phonemes: {weakest_phoneme_summary}. "
        + " ".join(statistics)
        + " Also provide a separate general speech improvement guide, using "
        "the overall practice statistics where relevant. Do not diagnose or "
        "infer anything beyond the statistics. "
        "Use only the retrieved source documents, cite recommendations with the "
        "source filename and page. For each weak phoneme, prioritize source "
        "material that explicitly addresses that sound. If the retrieved "
        "sources do not support sound-specific advice, say so clearly and do "
        "not present general activities as phoneme-specific guidance."
    )
    return target_summary, query


def _source_citation(document: Document) -> str:
    source = str(document.metadata.get("source", "Unknown source"))
    page_value = document.metadata.get("page")
    page = int(page_value) if page_value is not None else None
    citation = f"[Source: {source}"
    if page is not None:
        citation += f", page {page}"
    return f"{citation}]"


def _format_documents(documents: list[Document]) -> str:
    return "\n\n".join(
        f"{_source_citation(document)}\n{document.page_content}"
        for document in documents
    )


def _validate_answer_citations(answer: str, documents: list[Document]) -> None:
    allowed_citations = {
        _source_citation(document) for document in documents
    }
    answer_citations = re.findall(r"\[Source:[^\]\r\n]*\]", answer)
    if any(citation not in allowed_citations for citation in answer_citations):
        raise PracticeGuidanceCitationError(
            "The guidance model returned a citation that does not match a "
            "retrieved source."
        )


def _citations(
    documents: list[Document],
    *,
    response_generation: str,
    regeneration_reason: str | None = None,
) -> list[dict[str, Any]]:
    citations: list[dict[str, Any]] = []
    seen: set[tuple[str, int | None]] = set()
    for document in documents:
        source = str(document.metadata.get("source", "Unknown source"))
        page_value = document.metadata.get("page")
        page = int(page_value) if page_value is not None else None
        key = (source, page)
        if key in seen:
            continue
        seen.add(key)
        citation: dict[str, Any] = {"source": source}
        if page is not None:
            citation["page"] = page
        citation["response_generation"] = response_generation
        if regeneration_reason is not None:
            citation["regeneration_reason"] = regeneration_reason
        citations.append(citation)
    return citations


def _generate_answer(
    llm: Any,
    prompt: ChatPromptTemplate,
    query: str,
    context: str,
    failure_reason: str | None = None,
    previous_answer: str | None = None,
) -> str:
    failure_feedback = (
        json.dumps({"fail": failure_reason}, ensure_ascii=True)
        if failure_reason
        else "none"
    )
    chain = prompt | llm | StrOutputParser()
    return chain.invoke(
        {
            "input": query,
            "context": context,
            "failure_feedback": failure_feedback,
            "previous_answer": previous_answer or "none",
        }
    )


def _generate_reviewed_answer(
    *,
    llm: Any,
    prompt: ChatPromptTemplate,
    query: str,
    context: str,
    target_summary: str,
    documents: list[Document],
) -> tuple[str, str, str | None]:
    answer = _generate_answer(llm, prompt, query, context)
    if not answer.strip():
        failure_reason = "The generated answer was empty."
    else:
        failure_reason = review_practice_guidance(
            answer=answer,
            target_summary=target_summary,
            query=query,
            retrieved_context=context,
        )
        try:
            _validate_answer_citations(answer, documents)
        except PracticeGuidanceCitationError as error:
            citation_reason = str(error)
            failure_reason = (
                f"{failure_reason}; {citation_reason}"
                if failure_reason
                else citation_reason
            )

    response_generation = "initial"
    if failure_reason:
        answer = _generate_answer(
            llm,
            prompt,
            query,
            context,
            failure_reason=failure_reason,
            previous_answer=answer,
        )
        if not answer.strip():
            raise PracticeGuidanceGuardrailError(
                "The regenerated answer was empty after receiving the "
                f"output-review reason: {failure_reason}"
            )
        response_generation = "regenerated"

    _validate_answer_citations(answer, documents)
    return answer, response_generation, failure_reason


def get_practice_guidance(analytics: AnalyticsResponse) -> dict[str, Any]:
    target_summary, query = build_practice_query(analytics)
    llm = ChatGoogleGenerativeAI(
        model="gemini-3.5-flash-lite",
        api_key=get_gemini_api_key(),
    )
    prompt = ChatPromptTemplate.from_messages(
        [
            ("system", SYSTEM_PROMPT),
            (
                "human",
                "{input}\n\n"
                "Previous answer (when regenerating): {previous_answer}\n"
                "If this is a regeneration, use this output-review feedback "
                "to correct the previous answer: {failure_feedback}",
            ),
        ]
    )

    with MongoClient(
        get_mongodb_uri(),
        serverSelectionTimeoutMS=5000,
    ) as client:
        collection = client[get_rag_database_name()][get_rag_collection_name()]
        vector_store = MongoDBAtlasVectorSearch(
            collection=collection,
            embedding=embeddings,
            index_name=get_rag_index_name(),
            relevance_score_fn="cosine",
        )
        retriever = vector_store.as_retriever(
            search_kwargs={"k": RAG_TOP_K}
        )
        documents = retriever.invoke(query)
        if not documents:
            return {
                "target_summary": target_summary,
                "answer": (
                    "No matching reviewed guidance was found in the document "
                    "library. Add relevant source documents or try again after "
                    "the library has been indexed."
                ),
                "citations": [],
            }

        retrieved_context = _format_documents(documents)

    answer, response_generation, failure_reason = _generate_reviewed_answer(
        llm=llm,
        prompt=prompt,
        query=query,
        context=retrieved_context,
        target_summary=target_summary,
        documents=documents,
    )
    return {
        "target_summary": target_summary,
        "answer": answer,
        "citations": _citations(
            documents,
            response_generation=response_generation,
            regeneration_reason=failure_reason,
        ),
    }
