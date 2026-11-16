from functools import lru_cache

from langchain_core.embeddings import Embeddings
from langchain_google_genai import GoogleGenerativeAIEmbeddings

from app.services.rag.RagConfig import (
    EMBEDDING_DIMENSIONS,
    get_gemini_api_key,
)


@lru_cache(maxsize=1)
def _base_embeddings() -> GoogleGenerativeAIEmbeddings:
    return GoogleGenerativeAIEmbeddings(
        model="gemini-embedding-2",
        google_api_key=get_gemini_api_key(),
        output_dimensionality=EMBEDDING_DIMENSIONS,
    )


class PrefixedEmbeddings(Embeddings):
    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return _base_embeddings().embed_documents(
            [f"title: none | text: {text}" for text in texts]
        )

    def embed_query(self, text: str) -> list[float]:
        return _base_embeddings().embed_query(
            f"task: search result | query: {text}"
        )


embeddings = PrefixedEmbeddings()
