
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.analytics import router as analytics_router
from app.database import get_db

# TTS
from app.components.tts.ttsController import router as tts_router

# Child
from app.components.child import ChildController

# Game Controllers
from app.routers import RefCategoryApi, RefGameApi, WordGeneratedApi

from app.components.games import (
    GameProgressController,
    GameController,
    GameContentPatchingController,
    GameCompletionController,
)


# CREATE FASTAPI APPLICATION
app = FastAPI(title="Voaice Server")
app.include_router(analytics_router)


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
app.include_router(RefCategoryApi.router)
app.include_router(RefGameApi.router)
app.include_router(WordGeneratedApi.router)


# GAME ROUTERS
app.include_router(GameController.router)
app.include_router(GameCompletionController.router)
app.include_router(GameContentPatchingController.router)
app.include_router(GameProgressController.router)


# CHILD ROUTER
app.include_router(ChildController.router)


# TTS ROUTER
app.include_router(tts_router)


# ROOT ENDPOINT
@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello, FastAPI!"}


# DATABASE HEALTH CHECK
@app.get("/db-health")
def check_database(db: Session = Depends(get_db)):
    result = db.execute(
        text("SELECT 1")
    ).scalar_one()

    return {
        "database_connected": True,
        "result": result,
    }
