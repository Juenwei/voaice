import os
from typing import Iterator, cast
import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv

from app.services.storage.BaseStorageService import BaseStorageService

load_dotenv()


class S3StorageService(BaseStorageService):
    """AWS S3 implementation of BaseStorageService."""

    def __init__(
        self,
        bucket_name: str | None = None,
        region: str | None = None,
        access_key_id: str | None = None,
        secret_access_key: str | None = None,
    ) -> None:
        self.bucket_name = bucket_name or os.getenv("AWS_S3_BUCKET_NAME", "")
        self.region = region or os.getenv("AWS_REGION", "ap-southeast-1")
        aws_access_key = access_key_id or os.getenv("AWS_ACCESS_KEY_ID")
        aws_secret_key = secret_access_key or os.getenv("AWS_SECRET_ACCESS_KEY")

        if not self.bucket_name:
            raise ValueError("AWS_S3_BUCKET_NAME is not configured in environment.")
        if not aws_access_key or not aws_secret_key:
            raise ValueError("AWS_ACCESS_KEY_ID or AWS_SECRET_ACCESS_KEY is not configured in environment.")

        self.s3_client = boto3.client(
            "s3",
            region_name=self.region,
            aws_access_key_id=aws_access_key,
            aws_secret_access_key=aws_secret_key,
        )
        self.base_url = f"https://{self.bucket_name}.s3.{self.region}.amazonaws.com"

    def get_public_url(self, file_path: str) -> str:
        clean_key = file_path.lstrip("/")
        return f"{self.base_url}/{clean_key}"

    def file_exists(self, file_path: str) -> bool:
        clean_key = file_path.lstrip("/")
        try:
            self.s3_client.head_object(Bucket=self.bucket_name, Key=clean_key)
            return True
        except ClientError as exc:
            error_code = exc.response.get("Error", {}).get("Code", "")
            if error_code in ("404", "NoSuchKey", "403"):
                return False
            raise

    def upload_audio(self, audio_bytes: bytes, file_path: str) -> str:
        clean_key = file_path.lstrip("/")
        self.s3_client.put_object(
            Bucket=self.bucket_name,
            Key=clean_key,
            Body=audio_bytes,
            ContentType="audio/wav",
            CacheControl="public, max-age=31536000, immutable",
        )
        return self.get_public_url(clean_key)

    def download_audio(self, file_path: str) -> bytes:
        clean_key = file_path.lstrip("/")
        try:
            response = self.s3_client.get_object(Bucket=self.bucket_name, Key=clean_key)
            return response["Body"].read()
        except ClientError as exc:
            error_code = exc.response.get("Error", {}).get("Code", "")
            if error_code in ("404", "NoSuchKey"):
                raise FileNotFoundError(f"File '{clean_key}' not found in S3 bucket '{self.bucket_name}'.") from exc
            raise

    def stream_audio(self, file_path: str, chunk_size: int = 256 * 1024) -> Iterator[bytes]:
        clean_key = file_path.lstrip("/")
        try:
            response = self.s3_client.get_object(Bucket=self.bucket_name, Key=clean_key)
            body = response["Body"]
            while chunk := body.read(chunk_size):
                yield cast(bytes, chunk)
        except ClientError as exc:
            error_code = exc.response.get("Error", {}).get("Code", "")
            if error_code in ("404", "NoSuchKey"):
                raise FileNotFoundError(f"File '{clean_key}' not found in S3 bucket '{self.bucket_name}'.") from exc
            raise


def get_storage_service() -> BaseStorageService:
    """Factory returning the configured storage service (delegates to unified factory in app.services.storage)."""
    from app.services.storage import get_storage_service as _factory_get_storage_service
    return _factory_get_storage_service()
