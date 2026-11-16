from abc import ABC, abstractmethod
from typing import Iterator


class BaseStorageService(ABC):
    """Abstract interface for cloud audio storage (AWS S3 now, GCP Cloud Storage ready)."""

    @abstractmethod
    def file_exists(self, file_path: str) -> bool:
        """Check if an object already exists at the given storage key/path."""
        pass

    @abstractmethod
    def upload_audio(self, audio_bytes: bytes, file_path: str) -> str:
        """Upload WAV audio bytes to cloud storage and return its public/accessible URL."""
        pass

    @abstractmethod
    def get_public_url(self, file_path: str) -> str:
        """Return the accessible URL for an object key."""
        pass

    def download_audio(self, file_path: str) -> bytes:
        """Download raw audio bytes from storage."""
        raise NotImplementedError("download_audio is not implemented for this storage provider.")

    def stream_audio(self, file_path: str, chunk_size: int = 256 * 1024) -> Iterator[bytes]:
        """Yield chunks of audio bytes for HTTP streaming."""
        raise NotImplementedError("stream_audio is not implemented for this storage provider.")
