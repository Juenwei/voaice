import os

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.games.GameModel import Game, GameCompletion, GameProgress
from app.models.RefCategoryModel import RefCategory
from app.schemas.RefCategorySchema import RefCategoryResponse

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(prefix=f"{API_PREFIX}/ref-categories", tags=["ref-categories"])


@router.get("/", response_model=list[RefCategoryResponse])
def read_ref_categories(
    child_id: int | None = None,
    db: Session = Depends(get_db),
) -> list[RefCategoryResponse]:
    categories = list(db.scalars(select(RefCategory)).all())

    stars_by_category: dict[int, int] = {}
    if child_id is not None:
        stmt = (
            select(
                Game.ref_category_id,
                func.count(GameCompletion.id) * 3,
            )
            .join(GameProgress, GameProgress.game_id == Game.id)
            .join(GameCompletion, GameCompletion.game_progress_id == GameProgress.id)
            .where(Game.child_id == child_id)
            .group_by(Game.ref_category_id)
        )
        for cat_id, earned in db.execute(stmt).fetchall():
            if cat_id is not None:
                stars_by_category[cat_id] = min(earned, 12)

    return [
        RefCategoryResponse(
            id=cat.id,
            name=cat.name,
            description=cat.description,
            stars=stars_by_category.get(cat.id, 0),
            total_stars=12,
            totalStars=12,
        )
        for cat in categories
    ]


@router.get("/{category_id}", response_model=RefCategoryResponse)
def read_ref_category_by_id(
    category_id: int,
    child_id: int | None = None,
    db: Session = Depends(get_db),
) -> RefCategoryResponse:
    category = db.scalar(
        select(RefCategory).where(RefCategory.id == category_id)
    )
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reference category not found",
        )

    earned = 0
    if child_id is not None:
        stmt = (
            select(func.count(GameCompletion.id) * 3)
            .join(GameProgress, GameProgress.game_id == Game.id)
            .join(GameCompletion, GameCompletion.game_progress_id == GameProgress.id)
            .where(Game.child_id == child_id, Game.ref_category_id == category_id)
        )
        earned = db.scalar(stmt) or 0

    return RefCategoryResponse(
        id=category.id,
        name=category.name,
        description=category.description,
        stars=min(earned, 12),
        total_stars=12,
        totalStars=12,
    )
