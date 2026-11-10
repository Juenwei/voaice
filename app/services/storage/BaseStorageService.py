from abc import ABC, abstractmethod


class BaseStorageService(ABC):
    """Abstract interface for cloud audio storage (AWS S3 now, GCP Cloud Storage ready)."""

    @abstractmethod
    def file_exists(self, file_path: str) -> bool:
        """Check if an object already exists at the given storage key/path."""
        pass

    @abstractmethod
    def upload_audio(self, audio_bytes: bytes, file_path: str) -> str:
        """Upload WAV audio bytes to cloud storage and return its public URL."""
        pass

    @abstractmethod
    def get_public_url(self, file_path: str) -> str:
        """Return the public URL for an object key."""
        pass
