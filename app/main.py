from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session
from fastapi.middleware.cors import CORSMiddleware

from app.database import get_db
from app.routers import ref_category, ref_game
from app.components.games import GameProgressController, GameController,GameContentPatchingController,GameCompletionController

app = FastAPI(title="Voaice Server")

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

# Import API files
app.include_router(ref_category.router)
app.include_router(ref_game.router)

# Game Router
app.include_router(GameController.router)
app.include_router(GameCompletionController.router)
app.include_router(GameContentPatchingController.router)
app.include_router(GameProgressController.router)


@app.get("/")
def read_root() -> dict[str, str]:
    return {"message": "Hello, FastAPI!"}

@app.get("/db-health")
def check_database(db: Session = Depends(get_db)):
    result = db.execute(text("SELECT 1")).scalar_one()

    return {
        "database_connected": True,
        "result": result,
    }
