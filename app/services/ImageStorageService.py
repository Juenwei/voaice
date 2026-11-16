import os

import boto3
from botocore.exceptions import ClientError
from dotenv import load_dotenv

load_dotenv()


class ImageStorageService:
    """AWS S3 implementation for storing uploaded images."""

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

    def upload_image(self, image_bytes: bytes, file_path: str, content_type: str = "image/jpeg") -> str:
        clean_key = file_path.lstrip("/")
        self.s3_client.put_object(
            Bucket=self.bucket_name,
            Key=clean_key,
            Body=image_bytes,
            ContentType=content_type,
            CacheControl="public, max-age=31536000, immutable",
        )
        return self.get_public_url(clean_key)

    def upload(self, image_bytes: bytes, file_path: str, content_type: str = "image/jpeg") -> str:
        return self.upload_image(image_bytes=image_bytes, file_path=file_path, content_type=content_type)

    def delete_image(self, file_path: str) -> bool:
        clean_key = file_path.lstrip("/")
        try:
            self.s3_client.delete_object(Bucket=self.bucket_name, Key=clean_key)
            return True
        except ClientError:
            return False

    def list_images(self, prefix: str = "images/") -> list[str]:
        clean_prefix = prefix.strip("/")
        response = self.s3_client.list_objects_v2(Bucket=self.bucket_name, Prefix=f"{clean_prefix}/" if clean_prefix else "")
        contents = response.get("Contents", [])
        return [item["Key"] for item in contents if item.get("Key")]

    def get_image(self, file_path: str) -> bytes | None:
        clean_key = file_path.lstrip("/")
        try:
            response = self.s3_client.get_object(Bucket=self.bucket_name, Key=clean_key)
            return response.get("Body").read()
        except ClientError:
            return None


_image_storage_instance: ImageStorageService | None = None


def get_image_storage_service() -> ImageStorageService:
    """Factory returning the configured image storage service."""
    global _image_storage_instance
    if _image_storage_instance is None:
        _image_storage_instance = ImageStorageService()
    return _image_storage_instance


def get_storage_service() -> ImageStorageService:
    """Backward-compatible alias for code that expects a storage factory name."""
    return get_image_storage_service()
