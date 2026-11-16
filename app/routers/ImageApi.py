import mimetypes
import os
import re
from pathlib import Path

from fastapi import APIRouter, File, Form, HTTPException, Response, UploadFile, status
from google import genai
from google.genai import types
from pydantic import BaseModel, Field, field_validator

from app.services.ImageStorageService import get_image_storage_service
from app.services.WordGeneratedService import WordGeneratedService


API_PREFIX = os.getenv("API_PREFIX", "/api/v1") or "/api/v1"

router = APIRouter(prefix=f"{API_PREFIX}/images", tags=["images"])


class ImageGenerationRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=200)

    @field_validator("prompt")
    @classmethod
    def normalize_prompt(cls, value: str) -> str:
        prompt = value.strip().lower()
        if not prompt:
            raise ValueError("Prompt cannot be empty.")
        return prompt


def _sanitize_filename(filename: str | None) -> str:
    raw_name = (filename or "image").strip()
    if not raw_name:
        raw_name = "image"
    safe_name = Path(raw_name).name
    stem = Path(safe_name).stem
    suffix = Path(safe_name).suffix.lower() or ".png"
    cleaned_stem = re.sub(r"[^A-Za-z0-9._-]+", "-", stem).strip("-_.")
    if not cleaned_stem:
        cleaned_stem = "image"
    # return f"{cleaned_stem}-{uuid.uuid4().hex[:8]}{suffix}"
    return f"{cleaned_stem}{suffix}"


def _build_object_key(folder: str, filename: str | None) -> str:
    folder_name = (folder or "images").strip().strip("/")
    clean_name = _sanitize_filename(filename)
    if not folder_name:
        return clean_name
    return f"{folder_name}/{clean_name}"


@router.post("/generate")
def generate_image(request: ImageGenerationRequest) -> dict[str, str]:
    """ 
    Find or generate an image whose filename matches the sentence.
    If existing image is found, return its URL. 
    Otherwise, generate a new image using the Gemini API, store it in cloud storage, and return the newly generated image URL.
    """
    try:
        url = WordGeneratedService.find_sentence_image(request.prompt)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    return {
        "prompt": request.prompt,
        "url": url,
    }


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_image(
    file: UploadFile = File(...),
    folder: str = Form("images"),
) -> dict[str, str]:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only image files are allowed.",
        )

    storage = get_image_storage_service()
    file_bytes = await file.read()
    object_key = _build_object_key(folder, file.filename)
    url = storage.upload_image(file_bytes, object_key, content_type=file.content_type)

    return {
        "file_path": object_key,
        "url": url,
    }


@router.get("/")
@router.get("")
async def list_images(prefix: str = "images") -> list[dict[str, str]]:
    storage = get_image_storage_service()
    keys = storage.list_images(prefix=prefix)
    return [
        {
            "file_path": key,
            "url": storage.get_public_url(key),
        }
        for key in keys
    ]


@router.get("/content/{file_path:path}")
async def get_image_content(file_path: str) -> Response:
    storage = get_image_storage_service()
    image_bytes = storage.get_image(file_path)
    if image_bytes is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    media_type = mimetypes.guess_type(file_path)[0] or "application/octet-stream"
    return Response(
        content=image_bytes,
        media_type=media_type,
        headers={"Cache-Control": "public, max-age=31536000, immutable"},
    )


@router.get("/{file_path:path}")
async def get_image(file_path: str) -> dict[str, str]:
    storage = get_image_storage_service()
    if not storage.file_exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )
    return {
        "file_path": file_path,
        "url": storage.get_public_url(file_path),
    }


@router.put("/{file_path:path}")
async def update_image(
    file_path: str,
    file: UploadFile = File(...),
) -> dict[str, str]:
    if not file.content_type or not file.content_type.startswith("image/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only image files are allowed.",
        )

    storage = get_image_storage_service()
    if not storage.file_exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    file_bytes = await file.read()
    url = storage.upload_image(file_bytes, file_path, content_type=file.content_type)
    return {
        "file_path": file_path,
        "url": url,
    }


@router.delete("/{file_path:path}")
async def delete_image(file_path: str) -> dict[str, str | bool]:
    storage = get_image_storage_service()
    if not storage.file_exists(file_path):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Image not found.",
        )

    deleted = storage.delete_image(file_path)
    return {
        "file_path": file_path,
        "deleted": deleted,
    }
