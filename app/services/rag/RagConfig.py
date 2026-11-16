import os
from pathlib import Path

from dotenv import load_dotenv

load_dotenv()

SERVER_ROOT = Path(__file__).resolve().parents[3]
EMBEDDING_DIMENSIONS = 768
RAG_BATCH_SIZE = 50
RAG_TOP_K = 10


class RagConfigurationError(RuntimeError):
    pass


def _required_env(name: str) -> str:
    value = os.getenv(name)
    if not value:
        raise RagConfigurationError(f"{name} must be configured for RAG.")
    return value


def get_gemini_api_key() -> str:
    return _required_env("GEMINI_API_KEY")


def get_mongodb_uri() -> str:
    return _required_env("MONGODB_ATLAS_CLUSTER_URI")


def get_rag_database_name() -> str:
    return os.getenv("RAG_DATABASE_NAME", "voaice")


def get_rag_collection_name() -> str:
    return os.getenv("RAG_COLLECTION_NAME", "practice_knowledge")


def get_rag_index_name() -> str:
    return os.getenv("RAG_VECTOR_INDEX_NAME", "practice-guidance-vector-index")


def get_documents_directory() -> Path:
    configured_directory = os.getenv("RAG_DOCUMENTS_DIR")
    directory = (
        Path(configured_directory)
        if configured_directory
        else SERVER_ROOT / "knowledge_base"
    )
    if not directory.is_absolute():
        directory = SERVER_ROOT / directory
    return directory.resolve()
