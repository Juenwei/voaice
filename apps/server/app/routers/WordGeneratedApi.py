import os

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.RefCategoryModel import RefCategory
from app.schemas.RefCategorySchema import RefCategoryResponse
from app.services.WordGeneratedService import WordGeneratedService
from app.services.WordGeneratedService_Revamp import WordGeneratedServiceRevamp
from app.schemas.games import SentenceFormatResponse

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(prefix=f"{API_PREFIX}/word-generated", tags=["word-generated"])

@router.get("/")
def generate_word_for_game(
    game_id: int,
    category_id: int,
    child_id: int,
    db: Session = Depends(get_db),
) -> list[SentenceFormatResponse]:
    """Generate words or sentences for a game"""
    return WordGeneratedService.create_words_for_child(
        game_id=game_id,
        category_id=category_id,
        child_id=child_id,
        db=db,
    )
    # WordGeneratedServiceRevamp.create_words_for_child(
        # game_id=game_id,
        # category_id=category_id,
        # child_id=child_id,
        # db=db,
    # )
