import os
from urllib.parse import quote

from google.api_core.exceptions import NotFound

from app.services.storage.GCPStorageService import GCPStorageService


class ImageStorageService:
    """Google Cloud Storage implementation for storing uploaded images."""

    def __init__(self) -> None:
        self.storage = GCPStorageService()
        self.bucket_name = self.storage.bucket_name
        self.bucket = self.storage.bucket

        self.backend_url = (
            os.getenv("CLOUD_RUN_SERVICE_URL")
            or os.getenv("BACKEND_URL")
            or os.getenv("LOCAL_BACKEND_URL")
            or "http://localhost:8000"
        ).rstrip("/")
        raw_prefix = os.getenv("API_PREFIX", "/api/v1")
        self.api_prefix = f"/{raw_prefix.strip('/')}" if raw_prefix else ""

    def get_public_url(self, file_path: str) -> str:
        clean_key = file_path.lstrip("/")
        encoded_key = quote(clean_key, safe="/")
        return f"{self.backend_url}{self.api_prefix}/images/content/{encoded_key}"

    def file_exists(self, file_path: str) -> bool:
        clean_key = file_path.lstrip("/")
        return self.bucket.blob(clean_key).exists(client=self.storage.client)

    def upload_image(self, image_bytes: bytes, file_path: str, content_type: str = "image/jpeg") -> str:
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        blob.cache_control = "public, max-age=31536000, immutable"
        blob.upload_from_string(
            data=image_bytes,
            content_type=content_type,
            client=self.storage.client,
        )
        return self.get_public_url(clean_key)

    def upload(self, image_bytes: bytes, file_path: str, content_type: str = "image/jpeg") -> str:
        return self.upload_image(image_bytes=image_bytes, file_path=file_path, content_type=content_type)

    def delete_image(self, file_path: str) -> bool:
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        try:
            blob.delete(client=self.storage.client)
            return True
        except NotFound:
            return False

    def list_images(self, prefix: str = "images/") -> list[str]:
        clean_prefix = prefix.strip("/")
        blob_prefix = f"{clean_prefix}/" if clean_prefix else ""
        return [
            blob.name
            for blob in self.bucket.list_blobs(prefix=blob_prefix)
            if blob.name
        ]

    def get_image(self, file_path: str) -> bytes | None:
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        try:
            return blob.download_as_bytes(client=self.storage.client)
        except NotFound:
            return None


_image_storage_instance: ImageStorageService | None = None


def get_image_storage_service() -> ImageStorageService:
    """Factory returning the Google Cloud image storage service."""
    global _image_storage_instance
    if _image_storage_instance is None:
        _image_storage_instance = ImageStorageService()
    return _image_storage_instance


def get_storage_service() -> ImageStorageService:
    """Backward-compatible alias for code that expects a storage factory name."""
    return get_image_storage_service()
