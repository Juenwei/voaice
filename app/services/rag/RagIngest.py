#Run using "uv run python -m app.services.rag.RagIngest"

import argparse
import hashlib
import time
from collections import defaultdict
from pathlib import Path

from bson import ObjectId
from google.genai.errors import APIError
from langchain_core.documents import Document
from langchain_mongodb import MongoDBAtlasVectorSearch
from langchain_text_splitters import RecursiveCharacterTextSplitter
from pypdf import PdfReader
from pymongo import MongoClient
from pymongo.errors import AutoReconnect, NetworkTimeout, ServerSelectionTimeoutError

from app.services.rag.RagConfig import (
    EMBEDDING_DIMENSIONS,
    RAG_BATCH_SIZE,
    get_documents_directory,
    get_mongodb_uri,
    get_rag_collection_name,
    get_rag_database_name,
    get_rag_index_name,
)
from app.services.rag.RagEmbeddings import embeddings

RETRYABLE_GOOGLE_STATUS_CODES = {429, 500, 502, 503, 504}
MAX_BATCH_ATTEMPTS = 5


def load_pdf_pages(file_path: Path, documents_directory: Path) -> list[Document]:
    reader = PdfReader(str(file_path))
    source = file_path.relative_to(documents_directory).as_posix()
    documents: list[Document] = []
    for page_number, page in enumerate(reader.pages, start=1):
        text = page.extract_text()
        if text and text.strip():
            documents.append(
                Document(
                    page_content=text,
                    metadata={"source": source, "page": page_number},
                )
            )
    return documents


def _chunk_id(document: Document, chunk_number: int) -> str:
    identity = (
        f"{document.metadata['source']}:{document.metadata['page']}:"
        f"{chunk_number}:{document.page_content}"
    )
    return hashlib.sha256(identity.encode("utf-8")).hexdigest()[:24]


def _is_retryable(error: Exception) -> bool:
    if isinstance(error, APIError):
        return error.code in RETRYABLE_GOOGLE_STATUS_CODES
    return isinstance(
        error,
        (AutoReconnect, NetworkTimeout, ServerSelectionTimeoutError),
    )


def _add_batch(
    vector_store: MongoDBAtlasVectorSearch,
    batch: list[Document],
    ids: list[str],
) -> None:
    for attempt in range(MAX_BATCH_ATTEMPTS):
        try:
            vector_store.add_documents(batch, ids=ids)
            return
        except (APIError, AutoReconnect, NetworkTimeout, ServerSelectionTimeoutError) as error:
            if not _is_retryable(error) or attempt == MAX_BATCH_ATTEMPTS - 1:
                raise
            wait_seconds = 15 * (2**attempt)
            print(
                f"Temporary RAG ingestion error; retrying in "
                f"{wait_seconds}s ({attempt + 1}/{MAX_BATCH_ATTEMPTS})."
            )
            time.sleep(wait_seconds)


def ingest_documents(create_index: bool = False) -> int:
    documents_directory = get_documents_directory()
    if not documents_directory.is_dir():
        raise FileNotFoundError(
            f"RAG document directory does not exist: {documents_directory}"
        )
    pdf_files = sorted(documents_directory.rglob("*.pdf"))
    if not pdf_files:
        raise FileNotFoundError(
            f"No PDF source documents found in {documents_directory}."
        )

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=100,
    )

    with MongoClient(
        get_mongodb_uri(),
        serverSelectionTimeoutMS=5000,
    ) as client:
        client.admin.command("ping")
        database = client[get_rag_database_name()]
        collection_name = get_rag_collection_name()
        if collection_name not in database.list_collection_names():
            database.create_collection(collection_name)
        collection = database[collection_name]
        vector_store = MongoDBAtlasVectorSearch(
            collection=collection,
            embedding=embeddings,
            index_name=get_rag_index_name(),
            relevance_score_fn="cosine",
        )

        if create_index:
            vector_store.create_vector_search_index(
                dimensions=EMBEDDING_DIMENSIONS,
                wait_until_complete=60,
            )

        chunks_by_source: dict[str, list[Document]] = defaultdict(list)
        for pdf_file in pdf_files:
            pages = load_pdf_pages(pdf_file, documents_directory)
            if not pages:
                raise ValueError(
                    f"No readable text found in {pdf_file.name}. Use a PDF "
                    "with an extractable text layer before placing it in the "
                    "knowledge base."
                )
            for chunk in text_splitter.split_documents(pages):
                chunks_by_source[str(chunk.metadata["source"])].append(chunk)

        chunk_count = sum(len(chunks) for chunks in chunks_by_source.values())
        completed_batches = 0
        total_batches = (chunk_count + RAG_BATCH_SIZE - 1) // RAG_BATCH_SIZE

        for source, chunks in chunks_by_source.items():
            ids = [
                _chunk_id(chunk, chunk_number)
                for chunk_number, chunk in enumerate(chunks)
            ]
            for start in range(0, len(chunks), RAG_BATCH_SIZE):
                batch = chunks[start : start + RAG_BATCH_SIZE]
                batch_ids = ids[start : start + RAG_BATCH_SIZE]
                _add_batch(vector_store, batch, batch_ids)
                completed_batches += 1
                if completed_batches < total_batches:
                    time.sleep(60)

            keep_ids = [ObjectId(document_id) for document_id in ids]
            collection.delete_many(
                {
                    "source": source,
                    "_id": {"$nin": keep_ids},
                }
            )
            print(f"Indexed {len(chunks)} chunks from {source}.")

    print(f"Finished indexing {chunk_count} document chunks.")
    return chunk_count


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Chunk text-based PDF guidance and index it in MongoDB Atlas."
    )
    parser.add_argument(
        "--create-index",
        action="store_true",
        help="Create the configured 768-dimension Atlas vector index if missing.",
    )
    args = parser.parse_args()
    ingest_documents(create_index=args.create_index)


if __name__ == "__main__":
    main()
