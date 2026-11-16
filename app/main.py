
from dotenv import load_dotenv
load_dotenv()

from contextlib import asynccontextmanager
from typing import Annotated
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi_betterauth import BetterAuth, User
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.analytics import router as analytics_router
from app.Rag import router as practice_guidance_router
from app.database import get_db, settings
from app.components.child.weekly_analytics import router as weekly_analytics_router


# TTS
from app.components.text_to_speech.TextToSpeechController import router as tts_router

#vtt
from app.components.speech.speechController import (
    game_evaluation_router,
)
from app.components.speech.Test_SpeechController import (
    router as test_speech_router,
)

# Child
from app.components.child import ChildController

# Game Controllers
from app.routers import ImageApi, RefCategoryApi, RefGameApi, WordGeneratedApi

from app.components.games import (
    GameProgressController,
    GameController,
    GameContentPatchingController,
    GameCompletionController,
    TEST_G2PController,
    StorageController,
)


# LIFESPAN HANDLER (Pre-load ML models on startup)
@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        from app.components.speech.speechEngine import get_speech_engine
        print("Pre-warming speech engine...")
        get_speech_engine()
        print("Speech engine loaded and ready.")
    except Exception as e:
        print(f"Warning: Failed to pre-warm speech engine on startup: {e}")
    yield


# CREATE FASTAPI APPLICATION
app = FastAPI(title="Voaice Server", lifespan=lifespan)
app.include_router(analytics_router)
app.include_router(weekly_analytics_router)
app.include_router(practice_guidance_router)

# Initialize Better Auth JWT verification with Better Auth URL (Vite server)
better_auth = BetterAuth(settings.BETTER_AUTH_URL)


# CORS CONFIGURATION
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# CATEGORY AND GAME ROUTERS
app.include_router(
    RefCategoryApi.router,
    prefix="/api/v1"
)
# IMAGE, REF CATEGORY, REF GAME, AND WORD GENERATED ROUTERS
app.include_router(ImageApi.router)
app.include_router(RefCategoryApi.router)
app.include_router(RefGameApi.router)
app.include_router(WordGeneratedApi.router)

# STORAGE ROUTER (Audio Streaming Proxy & GCS Bucket Ping)
app.include_router(StorageController.router)


# GAME ROUTERS
app.include_router(GameController.router)
app.include_router(GameCompletionController.router)
app.include_router(GameContentPatchingController.router)
app.include_router(GameProgressController.router)
app.include_router(game_evaluation_router)
app.include_router(TEST_G2PController.router) #TODO : Temp for testingt the phonem is in database

# CHILD ROUTER
app.include_router(ChildController.router, prefix="/api/v1")
app.include_router(ChildController.router)




# TTS ROUTER
app.include_router(tts_router)

# TEST SPEECH RECOGNITION ROUTER (Practice Word / Sentence)
app.include_router(
    test_speech_router,
    prefix="/api/v1/speech",
    tags=["Test Speech Recognition"]
)


# ROOT ENDPOINT
@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello, FastAPI!"}


# DATABASE HEALTH CHECK
@app.get("/db-health")
@app.get("/api/v1/db-health")
def check_database(db: Session = Depends(get_db)):
    result = db.execute(
        text("SELECT 1")
    ).scalar_one()

    return {
        "database_connected": True,
        "result": result,
    }


# AUTH PROFILE ENDPOINT
@app.get("/api/v1/auth/me")
def get_current_user_profile(user: Annotated[User, Depends(better_auth)]):
    """
    Protected endpoint verified via Better Auth JWKS (EdDSA).
    Extracts the authenticated Google SSO user.
    """
    return {
        "status": "authenticated",
        "user": {
            "id": user.get("id") or user.get("sub"),
            "email": user.get("email"),
            "name": user.get("name"),
            "image": user.get("image"),
            "email_verified": user.get("emailVerified", False),
        },
    }


