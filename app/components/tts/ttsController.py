
import os

from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

from app.tts import create_speech

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter()


class TTSRequest(BaseModel):
    word: str
    mode: str = "normal"
    speed: str = "2"


@router.post(f"{API_PREFIX}/tts")
def generate_tts(request: TTSRequest):
    try:
        audio_bytes, syllables = create_speech(
            word=request.word,
            mode=request.mode,
            speed=request.speed
        )

        return Response(
            content=audio_bytes,
            media_type="audio/wav",
            headers={"X-Syllables": "-".join(syllables)}
        )

    except ValueError as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )

    except Exception as error:
        print("TTS error:", error)
        raise HTTPException(
            status_code=500,
            detail="Unable to generate speech."
        )
