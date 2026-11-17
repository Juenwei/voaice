import os

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.RefGameModel import RefGame
from app.schemas.RefGameSchema import RefGameResponse

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(prefix=f"{API_PREFIX}/ref-games", tags=["ref-games"])


@router.get("/", response_model=list[RefGameResponse])
def read_ref_games(db: Session = Depends(get_db)) -> list[RefGame]:
    return list(
        db.scalars(select(RefGame).where(RefGame.is_deleted.is_(False))).all()
    )


@router.get("/{game_id}", response_model=RefGameResponse)
def read_ref_game_by_id(game_id: int, db: Session = Depends(get_db)) -> RefGame:
    game = db.scalar(select(RefGame).where(RefGame.id == game_id))
    if game is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reference game not found",
        )
    return game