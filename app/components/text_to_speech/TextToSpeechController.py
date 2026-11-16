from typing import Annotated, Any
from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from fastapi.responses import Response
from pydantic import AliasChoices, BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.games.GameResponse import GameContentResponse
from app.services.TextToSpeechService import (
    TTSMode,
    TTSSpeed,
    _coerce_mode,
    _coerce_speed,
    create_speech,
    generate_and_store_content_audio,
    generate_and_store_game_audio,
)

router = APIRouter(tags=["Text To Speech (TTS & S3 Audio)"])
DbSessionDep = Annotated[Session, Depends(get_db)]


# =========================================================
# REQUEST & RESPONSE SCHEMAS
# =========================================================

class TTSRequest(BaseModel):
    word: str
    mode: TTSMode = TTSMode.NORMAL
    speed: TTSSpeed = TTSSpeed.NORMAL

    @field_validator("mode", mode="before")
    @classmethod
    def validate_mode(cls, value: Any) -> TTSMode:
        return _coerce_mode(value)

    @field_validator("speed", mode="before")
    @classmethod
    def validate_speed(cls, value: Any) -> TTSSpeed:
        return _coerce_speed(value)


class TTSBatchGenerateRequest(BaseModel):
    game_id: int = Field(
        ...,
        gt=0,
        description="Game ID in table 'game' to load vetted content from DB, generate audio in S3, and update columns",
    )
    speed: TTSSpeed = Field(
        default=TTSSpeed.NORMAL,
        description="Speech speed: 'slow' or 'normal'",
    )

    @field_validator("speed", mode="before")
    @classmethod
    def validate_speed(cls, value: Any) -> TTSSpeed:
        return _coerce_speed(value)


class TTSWordAudioResponse(BaseModel):
    word_id: int | None = None
    word: str
    syllables: list[str]
    audio_url: str
    syllable_audio_url: list[str]


class TTSContentAudioResponse(BaseModel):
    game_content_id: int | None = None
    status: str | None = None
    sentence: str | None = None
    sentence_audio_url: str | None = None
    audio_url: str | None = Field(default=None, validation_alias=AliasChoices("audio_url", "sentence_audio_url"))
    words: list[TTSWordAudioResponse] = []
    model_config = ConfigDict(populate_by_name=True)


class TTSBatchAudioResponse(BaseModel):
    game_id: int | None = None
    contents: list[TTSContentAudioResponse]


# =========================================================
# ENDPOINTS
# =========================================================

@router.post(
    "/api/v1/tts/content/{game_content_id}",
    response_model=GameContentResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate and upload missing 3-tier TTS audio for a single game_content_id, update DB, and return GameContentResponse",
)
def generate_content_tts_to_storage(
    game_content_id: Annotated[int, Path(gt=0, description="ID of the row in table 'game_contents'")],
    db: DbSessionDep,
    speed: TTSSpeed = Query(default=TTSSpeed.NORMAL, description="Speech speed: 'slow' or 'normal'"),
) -> GameContentResponse:
    """
    Loads the specified `game_contents` row and its `contents_word` rows,
    generates any missing audio (sentence_audio_url when len(words) > 1, word.audio_url, word.syllable_audio_url)
    via Gemini LLM TTS, uploads to Cloud Storage, updates PostgreSQL, and returns `GameContentResponse`.
    """
    try:
        updated_content = generate_and_store_content_audio(
            game_content_id=game_content_id,
            db=db,
            speed=speed,
        )
        return GameContentResponse.model_validate(updated_content)
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )
    except Exception as error:
        print(f"TTS Content S3 Generation Error (game_content_id={game_content_id}):", error)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unable to generate and store level speech in Cloud Storage: {error}",
        )


@router.post(
    "/api/v1/tts/generate_manual",
    response_model=TTSBatchAudioResponse,
    status_code=status.HTTP_200_OK,
    summary="Manually generate/backfill 3-tier TTS audio for game levels/words by game_id, upload to AWS S3, and update DB",
)
def generate_batch_tts_to_s3(
    payload: TTSBatchGenerateRequest,
    db: DbSessionDep,
) -> TTSBatchAudioResponse:
    """
    Loads all verified `game_contents` and `contents_word` for the given `game_id` directly from the database,
    generates any missing audio (Sentence, Word Normal, Word Syllables) via Gemini TTS, uploads to AWS S3,
    updates PostgreSQL columns, and returns the complete audio manifest.
    """
    try:
        result = generate_and_store_game_audio(
            game_id=payload.game_id,
            db=db,
            speed=payload.speed,
        )
        return TTSBatchAudioResponse.model_validate(result)

    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=str(error),
        )
    except Exception as error:
        print("TTS S3 Generation Error:", error)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unable to generate and store speech in S3: {error}",
        )


def _stream_tts_audio(word: str, mode: Any, speed: Any) -> Response:
    """Helper to generate speech and return as an audio/wav Response."""
    audio_bytes, syllables = create_speech(
        word=word,
        mode=mode,
        speed=speed,
    )
    return Response(
        content=audio_bytes,
        media_type="audio/wav",
        headers={"X-Syllables": "-".join(syllables)},
    )


@router.post(
    "/api/v1/tts/testing",
    summary="TESTING Feature : Generate raw WAV audio stream for a single word (POST via JSON)",
)
def generate_tts_post(request: TTSRequest):
    try:
        return _stream_tts_audio(
            word=request.word,
            mode=request.mode,
            speed=request.speed,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )
    except Exception as error:
        print("TTS error:", error)
        raise HTTPException(
            status_code=500,
            detail=f"Unable to generate speech: {error}",
        )


@router.get(
    "/api/v1/tts/testing",
    summary="TESTING Feature : Stream raw WAV audio for a single word (GET via Query params / Browser)",
)
def generate_tts_get(
    word: str = Query(default="Applications", description="Word to pronounce"),
    mode: TTSMode = Query(default=TTSMode.NORMAL, description="TTS Mode: 'normal' or 'syllable'"),
    speed: TTSSpeed = Query(default=TTSSpeed.NORMAL, description="TTS Speed: 'normal' or 'slow'"),
):
    try:
        return _stream_tts_audio(
            word=word,
            mode=mode,
            speed=speed,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error),
        )
    except Exception as error:
        print("TTS error:", error)
        raise HTTPException(
            status_code=500,
            detail=f"Unable to generate speech: {error}",
        )
