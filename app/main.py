
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.tts import create_speech


# =========================================================
# CREATE FASTAPI APPLICATION
# =========================================================

app = FastAPI(title="Voaice Server")


# =========================================================
# CORS CONFIGURATION
# Allows React frontend to communicate with FastAPI
# =========================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =========================================================
# ROOT ENDPOINT
# =========================================================

@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello, FastAPI!"}


# =========================================================
# DATABASE HEALTH CHECK
# =========================================================

@app.get("/db-health")
def check_database(db: Session = Depends(get_db)):

    result = db.execute(
        text("SELECT 1")
    ).scalar_one()

    return {
        "database_connected": True,
        "result": result,
    }


# =========================================================
# TEXT-TO-SPEECH REQUEST MODEL
# =========================================================

class TTSRequest(BaseModel):
    word: str
    mode: str = "normal"
    speed: str = "2"


# =========================================================
# TEXT-TO-SPEECH API
# =========================================================

@app.post("/api/v1/tts")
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
            headers={
                "X-Syllables": "-".join(syllables)
            }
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
