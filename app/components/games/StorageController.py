import os
import time
import logging
from typing import Any

from fastapi import APIRouter, HTTPException, Query, Response, status
from fastapi.responses import StreamingResponse

from app.services.storage import get_storage_service, GCPStorageService

logger = logging.getLogger(__name__)

API_PREFIX = os.getenv("API_PREFIX", "/api/v1") or "/api/v1"
router = APIRouter(
    prefix=f"{API_PREFIX}/storage",
    tags=["TEST Storage"], 
)


def ping_gcs_bucket(probe_write: bool = True) -> dict[str, Any]:
    """
    Pings and validates the Google Cloud Storage (GCS) bucket.

    Checks:
    1. Authentication & configuration (Service Account JSON or Cloud Run ADC)
    2. Connection test and bucket existence check (`bucket.exists()`)
    3. Bucket metadata inspection (location, storage class, creation time)
    4. Optional read/write/delete probe to verify full IAM permissions

    Returns:
        dict containing connection health status, latency, and bucket details.
    """
    start_time = time.perf_counter()
    report: dict[str, Any] = {
        "status": "unknown",
        "provider": "gcp",
        "timestamp": time.time(),
    }

    try:
        storage_svc = get_storage_service()

        # Check if the active storage provider is GCP
        if isinstance(storage_svc, GCPStorageService):
            active_gcp = storage_svc
        else:
            # Fallback instantiate GCPStorageService if default provider is S3
            active_gcp = GCPStorageService()

        report["mode"] = getattr(active_gcp, "mode", "unknown")
        report["bucket_name"] = active_gcp.bucket_name

        # Verify client authentication
        client = getattr(active_gcp, "client", None)
        if client is None:
            report["status"] = "unauthenticated"
            report["error"] = (
                "GCP Storage client is not authenticated. Please ensure GOOGLE_APPLICATION_CREDENTIALS "
                "points to a valid service account JSON file, or Application Default Credentials (ADC) are configured."
            )
            report["hint"] = "Check GOOGLE_APPLICATION_CREDENTIALS in your .env file."
            return report

        report["project_id"] = client.project or os.getenv("GCP_PROJECT_ID")

        target_bucket_name = active_gcp.bucket_name
        if not target_bucket_name:
            report["status"] = "misconfigured"
            report["error"] = "GCP_STORAGE_BUCKET_NAME is not configured in .env."
            return report

        bucket = client.bucket(target_bucket_name)

        # 1. Bucket existence check (Connectivity Ping)
        exists_start = time.perf_counter()
        try:
            exists = bucket.exists(client=client)
            exists_ms = round((time.perf_counter() - exists_start) * 1000, 2)
            report["bucket_exists"] = exists
            report["ping_latency_ms"] = exists_ms

            if not exists:
                report["status"] = "bucket_not_found"
                report["error"] = (
                    f"Bucket '{target_bucket_name}' does not exist in project '{client.project}'."
                )
                report["hint"] = f"Verify the bucket name '{target_bucket_name}' in Google Cloud Console."
                return report

            # 2. Bucket metadata inspection (if permitted)
            try:
                bucket.reload(client=client)
                report["metadata"] = {
                    "location": bucket.location,
                    "location_type": bucket.location_type,
                    "storage_class": bucket.storage_class,
                    "time_created": str(bucket.time_created),
                }
            except Exception as meta_exc:
                logger.info("[StorageController] Bucket metadata restricted: %s", meta_exc)
                report["metadata"] = {"note": "Metadata read restricted (storage.buckets.get omitted)"}

        except Exception as bucket_exc:
            exists_ms = round((time.perf_counter() - exists_start) * 1000, 2)
            report["ping_latency_ms"] = exists_ms
            # If 403 Forbidden on bucket-level check (storage.buckets.get is missing on object-only roles)
            if "403" in str(bucket_exc) or "storage.buckets.get" in str(bucket_exc):
                logger.info(
                    "[StorageController] Service account lacks 'storage.buckets.get'. "
                    "This is normal when using object-only roles (e.g. Storage Object Admin). "
                    "Proceeding to verify object-level read/write permissions..."
                )
                report["bucket_exists"] = True
                report["bucket_access"] = "object_level_only (storage.buckets.get not granted)"
                report["metadata"] = {
                    "note": "Bucket metadata omitted (add 'Storage Legacy Bucket Reader' role to view metadata)"
                }
            else:
                report["status"] = "bucket_check_failed"
                report["error"] = str(bucket_exc)
                return report

        # 3. Optional Read/Write/Delete Probe (Full IAM validation)
        if probe_write:
            probe_key = f"_healthcheck/probe_{int(time.time() * 1000)}.txt"
            probe_blob = bucket.blob(probe_key)
            probe_data = b"voaice-gcs-ping-probe"
            probe_results: dict[str, Any] = {}

            try:
                # Test write
                write_start = time.perf_counter()
                probe_blob.upload_from_string(probe_data, content_type="text/plain", client=client)
                probe_results["write"] = f"success ({round((time.perf_counter() - write_start) * 1000, 2)}ms)"

                # Test read
                read_start = time.perf_counter()
                downloaded = probe_blob.download_as_bytes(client=client)
                read_ok = (downloaded == probe_data)
                probe_results["read"] = (
                    f"success ({round((time.perf_counter() - read_start) * 1000, 2)}ms)"
                    if read_ok
                    else "content_mismatch"
                )

                # Test delete
                del_start = time.perf_counter()
                probe_blob.delete(client=client)
                probe_results["delete"] = f"success ({round((time.perf_counter() - del_start) * 1000, 2)}ms)"
                probe_results["passed"] = read_ok
            except Exception as probe_exc:
                logger.error("[StorageController] Probe failed: %s", probe_exc)
                probe_results["error"] = str(probe_exc)
                probe_results["passed"] = False
                # Attempt best-effort cleanup
                try:
                    if probe_blob.exists(client=client):
                        probe_blob.delete(client=client)
                except Exception:
                    pass

            report["probe"] = probe_results
            if not probe_results.get("passed", False):
                report["status"] = "read_write_probe_failed"
                report["error"] = probe_results.get("error", "Probe read/write verification failed.")
                return report
        else:
            # Quick object-level existence probe (verifies object read access without writing)
            try:
                test_blob = bucket.blob("_healthcheck/ping.txt")
                test_blob.exists(client=client)
                report["object_read_check"] = "passed"
            except Exception as obj_exc:
                report["status"] = "object_check_failed"
                report["error"] = str(obj_exc)
                return report

        total_latency_ms = round((time.perf_counter() - start_time) * 1000, 2)
        report["total_latency_ms"] = total_latency_ms
        report["status"] = "healthy"
        return report

    except Exception as exc:
        logger.error("[StorageController] Unexpected error in ping_gcs_bucket: %s", exc, exc_info=True)
        report["status"] = "error"
        report["error"] = str(exc)
        report["total_latency_ms"] = round((time.perf_counter() - start_time) * 1000, 2)
        return report


# =============================================================================
# API Endpoints
# =============================================================================

@router.get(
    "/ping",
    summary="Ping and verify GCS bucket health",
    response_description="GCS connection and health check status",
)
@router.get(
    "/health",
    summary="Storage health check",
    response_description="GCS connection and health check status",
)
def ping_storage_endpoint(
    response: Response,
    probe_write: bool = Query(
        default=True,
        description="Whether to perform an end-to-end read/write/delete probe test on the bucket",
    ),
) -> dict[str, Any]:
    """
    Health check endpoint that pings the GCS bucket.
    Validates credentials, connection, bucket existence, and read/write access.
    """
    report = ping_gcs_bucket(probe_write=probe_write)
    if report.get("status") != "healthy":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return report


@router.get(
    "/audio/{file_path:path}",
    summary="Stream audio file from storage through backend proxy",
)
def stream_audio_file(file_path: str):
    """
    Stream an audio file from cloud storage (GCS/S3) through the backend proxy.

    Solves the GCP Organization Policy restriction where public bucket access
    ('allUsers') is prohibited, allowing local frontend and browser audio elements
    to play audio files securely via backend authentication.
    """
    storage_svc = get_storage_service()
    clean_path = file_path.lstrip("/")

    if not storage_svc.file_exists(clean_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Audio file '{clean_path}' not found in storage.",
        )

    try:
        stream = storage_svc.stream_audio(clean_path)
        filename = clean_path.split("/")[-1]
        return StreamingResponse(
            stream,
            media_type="audio/wav",
            headers={
                "Accept-Ranges": "bytes",
                "Cache-Control": "public, max-age=31536000, immutable",
                "Content-Disposition": f'inline; filename="{filename}"',
            },
        )
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Audio file '{clean_path}' not found in storage.",
        )
    except Exception as exc:
        logger.error("[StorageController] Error streaming audio file %s: %s", clean_path, exc, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to stream audio file: {str(exc)}",
        )
