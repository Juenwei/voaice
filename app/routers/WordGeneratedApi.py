import os

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.RefCategoryModel import RefCategory
from app.schemas.RefCategorySchema import RefCategoryResponse
from app.services.WordGeneratedService import WordGeneratedService
from app.schemas.games import SentenceFormatResponse

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(prefix=f"{API_PREFIX}/word-generated", tags=["word-generated"])

@router.get("/")
def generate_word_for_game(
    game: str,
    category: str,
    child_id: int,
    db: Session = Depends(get_db),
) -> list[SentenceFormatResponse]:
    return WordGeneratedService.create_words_for_child(game, category, child_id, db)
