import os
import logging
from typing import Iterator, cast
from dotenv import load_dotenv
from google.api_core.exceptions import NotFound
from google.cloud import storage
from google.oauth2 import service_account

from app.services.storage.BaseStorageService import BaseStorageService

load_dotenv()
logger = logging.getLogger(__name__)


class GCPLocalStorageService(BaseStorageService):
    """
    Version 1: Local Backend Mode (Streaming / Audio Proxy).

    Use Case:
        Local development and testing where GCP Organization Policy enforces
        'Enforce public access prevention' (PAP) on the bucket, blocking direct
        public access ('allUsers' or 'allAuthenticatedUsers').

    Key Characteristics:
        1. Authentication: Uses a local Service Account JSON file specified by
           `GOOGLE_APPLICATION_CREDENTIALS` (or passed explicitly).
        2. Audio URL: `get_public_url()` points to the local FastAPI streaming proxy
           endpoint (e.g. `http://localhost:8000/api/v1/storage/audio/{file_path}`),
           allowing the frontend/browser to play audio seamlessly without 403 Forbidden.
        3. Streaming: Implements `stream_audio()` and `download_audio()` so the
           FastAPI backend can stream chunks directly from the private GCS bucket.
    """

    def __init__(
        self,
        bucket_name: str | None = None,
        project_id: str | None = None,
        credentials_path: str | None = None,
        backend_url: str | None = None,
        api_prefix: str | None = None,
    ) -> None:
        self.bucket_name = (
            bucket_name
            or os.getenv("GCP_STORAGE_BUCKET_NAME")
            or os.getenv("GCS_BUCKET_NAME", "")
        )
        self.project_id = project_id or os.getenv("GCP_PROJECT_ID")
        self.credentials_path = (
            credentials_path
            or os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
            or os.getenv("GCP_KEY_FILE")
        )
        self.backend_url = (
            backend_url
            or os.getenv("BACKEND_URL")
            or os.getenv("LOCAL_BACKEND_URL")
            or "http://localhost:8000"
        ).rstrip("/")
        raw_prefix = api_prefix or os.getenv("API_PREFIX", "/api/v1")
        self.api_prefix = f"/{raw_prefix.strip('/')}" if raw_prefix else ""

        if not self.bucket_name:
            raise ValueError("GCP_STORAGE_BUCKET_NAME is not configured in environment.")

        # Authenticate using explicit service account file if present, else fallback to ADC
        self.client: storage.Client | None = None
        self.credentials = None

        if self.credentials_path:
            resolved_path = self.credentials_path
            if not os.path.exists(resolved_path):
                project_root = os.path.abspath(
                    os.path.join(os.path.dirname(__file__), "..", "..", "..")
                )
                candidate = os.path.join(project_root, self.credentials_path)
                if os.path.exists(candidate):
                    resolved_path = candidate
            self.credentials_path = resolved_path

        if self.credentials_path and os.path.exists(self.credentials_path):
            try:
                self.credentials = service_account.Credentials.from_service_account_file(
                    self.credentials_path
                )
                self.client = storage.Client(
                    project=self.project_id or getattr(self.credentials, "project_id", None),
                    credentials=self.credentials,
                )
            except Exception as exc:
                logger.error("[GCPLocalStorageService] Failed to load credentials file '%s': %s", self.credentials_path, exc)
        else:
            # Handle invalid path in GOOGLE_APPLICATION_CREDENTIALS environment variable
            saved_cred_env = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
            if saved_cred_env and not os.path.exists(saved_cred_env):
                os.environ.pop("GOOGLE_APPLICATION_CREDENTIALS", None)

            try:
                self.client = storage.Client(project=self.project_id)
            except Exception as exc:
                logger.warning(
                    "[GCPLocalStorageService] Could not initialize authenticated GCP client: %s. "
                    "Set GOOGLE_APPLICATION_CREDENTIALS to a valid Service Account JSON file path.",
                    exc,
                )
                self.client = None
            finally:
                if saved_cred_env is not None and "GOOGLE_APPLICATION_CREDENTIALS" not in os.environ:
                    os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = saved_cred_env

    @property
    def bucket(self):
        if self.client is None:
            raise RuntimeError(
                f"GCP Storage client is not authenticated. Please ensure a valid Service Account JSON "
                f"is configured via GOOGLE_APPLICATION_CREDENTIALS or that ADC is available."
            )
        return self.client.bucket(self.bucket_name)

    def get_public_url(self, file_path: str) -> str:
        """
        Returns a backend streaming proxy URL instead of a direct GCS URL.
        Example: http://localhost:8000/api/v1/storage/audio/audio/words/normal/apple.wav
        """
        clean_key = file_path.lstrip("/")
        return f"{self.backend_url}{self.api_prefix}/storage/audio/{clean_key}"

    def file_exists(self, file_path: str) -> bool:
        """Checks if a blob exists in the private GCS bucket."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        return blob.exists(client=self.client)

    def upload_audio(self, audio_bytes: bytes, file_path: str) -> str:
        """Uploads WAV audio bytes to the private GCS bucket and returns the proxy URL."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        blob.cache_control = "private, max-age=31536000"
        blob.upload_from_string(
            data=audio_bytes,
            content_type="audio/wav",
            client=self.client,
        )
        return self.get_public_url(clean_key)

    def download_audio(self, file_path: str) -> bytes:
        """Downloads raw audio bytes from the private GCS bucket using service account auth."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        try:
            return blob.download_as_bytes(client=self.client)
        except NotFound as exc:
            raise FileNotFoundError(
                f"Audio file '{clean_key}' not found in bucket '{self.bucket_name}'."
            ) from exc

    def stream_audio(self, file_path: str, chunk_size: int = 256 * 1024) -> Iterator[bytes]:
        """Streams audio bytes from GCS in chunks for FastAPI StreamingResponse."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        if not blob.exists(client=self.client):
            raise FileNotFoundError(
                f"Audio file '{clean_key}' not found in bucket '{self.bucket_name}'."
            )
        with blob.open("rb", client=self.client) as stream:
            while chunk := stream.read(chunk_size):
                yield cast(bytes, chunk)


class GCPCloudRunStorageService(BaseStorageService):
    """
    Version 2: Cloud Run Mode (Production ADC).

    Use Case:
        Production deployment where the FastAPI backend runs inside GCP Cloud Run.

    Key Characteristics:
        1. Authentication: Automatically acquires Application Default Credentials (ADC)
           from the Cloud Run metadata server (Compute/Custom Service Account).
           No JSON key file is mounted or needed inside the container.
        2. Audio URL:
           - Direct GCS URL (e.g. `https://storage.googleapis.com/{bucket}/{file_path}`
             or custom CDN domain) if public access / Cloud CDN is enabled in production.
           - Cloud Run proxy URL (e.g. `https://{cloud_run_domain}/api/v1/storage/audio/{file_path}`)
             if `use_proxy=True` or `GCP_USE_PROXY=true` (for org policies that remain strict in prod).
        3. Operations: Full upload, check, download, and streaming capabilities.
    """

    def __init__(
        self,
        bucket_name: str | None = None,
        project_id: str | None = None,
        cloud_run_url: str | None = None,
        api_prefix: str | None = None,
        use_proxy: bool | None = None,
        public_url_prefix: str | None = None,
    ) -> None:
        self.bucket_name = (
            bucket_name
            or os.getenv("GCP_STORAGE_BUCKET_NAME")
            or os.getenv("GCS_BUCKET_NAME", "")
        )
        self.project_id = project_id or os.getenv("GCP_PROJECT_ID")
        self.cloud_run_url = (
            cloud_run_url
            or os.getenv("CLOUD_RUN_SERVICE_URL")
            or os.getenv("BACKEND_URL")
        )
        if self.cloud_run_url:
            self.cloud_run_url = self.cloud_run_url.rstrip("/")

        raw_prefix = api_prefix or os.getenv("API_PREFIX", "/api/v1")
        self.api_prefix = f"/{raw_prefix.strip('/')}" if raw_prefix else ""

        # Flag to decide if Cloud Run should proxy audio or return direct URLs
        if use_proxy is not None:
            self.use_proxy = use_proxy
        else:
            env_proxy = os.getenv("GCP_USE_PROXY", "").strip().lower()
            self.use_proxy = env_proxy in ("true", "1", "yes")

        self.public_url_prefix = (
            public_url_prefix
            or os.getenv("GCS_PUBLIC_URL_PREFIX")
            or f"https://storage.googleapis.com/{self.bucket_name}"
        ).rstrip("/")

        if not self.bucket_name:
            raise ValueError("GCP_STORAGE_BUCKET_NAME is not configured in environment.")

        # In Cloud Run, ADC is automatically handled by the metadata server
        self.client: storage.Client | None = None
        saved_cred_env = os.environ.get("GOOGLE_APPLICATION_CREDENTIALS")
        if saved_cred_env and not os.path.exists(saved_cred_env):
            os.environ.pop("GOOGLE_APPLICATION_CREDENTIALS", None)

        try:
            self.client = storage.Client(project=self.project_id)
        except Exception as exc:
            logger.warning(
                "[GCPCloudRunStorageService] Could not initialize ADC client: %s", exc
            )
            self.client = None
        finally:
            if saved_cred_env is not None and "GOOGLE_APPLICATION_CREDENTIALS" not in os.environ:
                os.environ["GOOGLE_APPLICATION_CREDENTIALS"] = saved_cred_env

    @property
    def bucket(self):
        if self.client is None:
            raise RuntimeError(
                f"GCP Storage client is not authenticated. Please ensure Application Default "
                f"Credentials (ADC) are available in the Cloud Run runtime environment."
            )
        return self.client.bucket(self.bucket_name)

    def get_public_url(self, file_path: str) -> str:
        """
        Returns the appropriate URL for Cloud Run:
        - If proxy is active and cloud_run_url is set: returns Cloud Run proxy endpoint URL.
        - Otherwise returns direct GCS / CDN URL.
        """
        clean_key = file_path.lstrip("/")
        if self.use_proxy and self.cloud_run_url:
            return f"{self.cloud_run_url}{self.api_prefix}/storage/audio/{clean_key}"
        return f"{self.public_url_prefix}/{clean_key}"

    def file_exists(self, file_path: str) -> bool:
        """Checks if a blob exists in the GCS bucket."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        return blob.exists(client=self.client)

    def upload_audio(self, audio_bytes: bytes, file_path: str) -> str:
        """Uploads WAV audio bytes to the GCS bucket."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        blob.cache_control = "public, max-age=31536000, immutable"
        blob.upload_from_string(
            data=audio_bytes,
            content_type="audio/wav",
            client=self.client,
        )
        return self.get_public_url(clean_key)

    def download_audio(self, file_path: str) -> bytes:
        """Downloads raw audio bytes from the GCS bucket."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        try:
            return blob.download_as_bytes(client=self.client)
        except NotFound as exc:
            raise FileNotFoundError(
                f"Audio file '{clean_key}' not found in bucket '{self.bucket_name}'."
            ) from exc

    def stream_audio(self, file_path: str, chunk_size: int = 256 * 1024) -> Iterator[bytes]:
        """Streams audio bytes from GCS in chunks for FastAPI StreamingResponse."""
        clean_key = file_path.lstrip("/")
        blob = self.bucket.blob(clean_key)
        if not blob.exists(client=self.client):
            raise FileNotFoundError(
                f"Audio file '{clean_key}' not found in bucket '{self.bucket_name}'."
            )
        with blob.open("rb", client=self.client) as stream:
            while chunk := stream.read(chunk_size):
                yield cast(bytes, chunk)


class GCPStorageService(BaseStorageService):
    """
    Unified Google Cloud Storage Service facade.

    Automatically switches between:
    - 'local' (GCPLocalStorageService): Local development mode with Service Account JSON
      and streaming proxy URLs (default locally or when GCP_STORAGE_MODE=local).
    - 'cloud_run' (GCPCloudRunStorageService): Cloud Run production mode using ADC
      (default when K_SERVICE is present or when GCP_STORAGE_MODE=cloud_run).

    Example Usage:
        # 1. Automatic detection from environment:
        storage_svc = GCPStorageService()

        # 2. Explicit mode selection:
        local_svc = GCPStorageService(mode="local")
        cloud_svc = GCPStorageService(mode="cloud_run")

        # 3. Direct class usage:
        local_svc = GCPLocalStorageService()
        cloud_svc = GCPCloudRunStorageService()
    """

    def __init__(
        self,
        mode: str | None = None,
        bucket_name: str | None = None,
        project_id: str | None = None,
        credentials_path: str | None = None,
        backend_url: str | None = None,
        api_prefix: str | None = None,
        cloud_run_url: str | None = None,
        use_proxy: bool | None = None,
        public_url_prefix: str | None = None,
    ) -> None:
        selected_mode = (
            mode
            or os.getenv("GCP_STORAGE_MODE")
            or ("cloud_run" if os.getenv("K_SERVICE") else "local")
        ).strip().lower()

        self.mode = "cloud_run" if selected_mode in ("cloud_run", "cloudrun", "prod", "production") else "local"

        if self.mode == "cloud_run":
            self.service: BaseStorageService = GCPCloudRunStorageService(
                bucket_name=bucket_name,
                project_id=project_id,
                cloud_run_url=cloud_run_url,
                api_prefix=api_prefix,
                use_proxy=use_proxy,
                public_url_prefix=public_url_prefix,
            )
        else:
            self.service = GCPLocalStorageService(
                bucket_name=bucket_name,
                project_id=project_id,
                credentials_path=credentials_path,
                backend_url=backend_url,
                api_prefix=api_prefix,
            )

    @property
    def bucket_name(self) -> str:
        return getattr(self.service, "bucket_name", "")

    @property
    def client(self) -> storage.Client:
        return getattr(self.service, "client")

    @property
    def bucket(self):
        return getattr(self.service, "bucket")

    def get_public_url(self, file_path: str) -> str:
        return self.service.get_public_url(file_path)

    def file_exists(self, file_path: str) -> bool:
        return self.service.file_exists(file_path)

    def upload_audio(self, audio_bytes: bytes, file_path: str) -> str:
        return self.service.upload_audio(audio_bytes, file_path)

    def download_audio(self, file_path: str) -> bytes:
        return self.service.download_audio(file_path)

    def stream_audio(self, file_path: str, chunk_size: int = 256 * 1024) -> Iterator[bytes]:
        return self.service.stream_audio(file_path, chunk_size=chunk_size)
