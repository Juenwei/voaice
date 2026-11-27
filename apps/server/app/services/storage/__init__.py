import os
from app.services.storage.BaseStorageService import BaseStorageService
from app.services.storage.S3StorageService import S3StorageService
from app.services.storage.GCPStorageService import (
    GCPStorageService,
    GCPLocalStorageService,
    GCPCloudRunStorageService,
)

_storage_instance: BaseStorageService | None = None


def get_storage_service() -> BaseStorageService:
    """
    Factory returning the configured storage service singleton.
    Selects provider based on the STORAGE_PROVIDER environment variable:
    - 'gcp' or 'gcs': GCPStorageService (with GCP_STORAGE_MODE='local' or 'cloud_run')
    - 's3' (default): S3StorageService
    """
    global _storage_instance
    if _storage_instance is None:
        provider = os.getenv("STORAGE_PROVIDER", "gcp").strip().lower()
        if provider in ("gcp", "gcs"):
            _storage_instance = GCPStorageService()
        else:
            _storage_instance = S3StorageService()
    return _storage_instance


__all__ = [
    "BaseStorageService",
    "S3StorageService",
    "GCPStorageService",
    "GCPLocalStorageService",
    "GCPCloudRunStorageService",
    "get_storage_service",
]
