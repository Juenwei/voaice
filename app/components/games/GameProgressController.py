import os
from typing import Annotated

from fastapi import Depends, APIRouter, HTTPException, Path, Query, status
from sqlalchemy import select
from sqlalchemy.exc import ProgrammingError
from sqlalchemy.orm import Session, joinedload, load_only

from app.database import get_db
from app.components.games.enums.GameStatus import GameContentStatus, GameProgressStatus
from app.schemas.games.GameResponse import (
    GameProgressResponse,
    IncompleteCategoryGameContentSummary,
    IncompleteCategoryGameInfo,
    IncompleteCategoryProgressResponse,
    IncompleteCategoryRefCategoryInfo,
    IncompleteCategoryRefGameInfo,
)
from app.models.games.GameModel import Game, GameProgress
from app.models.RefCategoryModel import RefCategory
from app.models.RefGameModel import RefGame
from app.models.games.GameContentModel import GameContent

API_PREFIX = os.getenv("API_PREFIX", "/api/v1") or "/api/v1"

# =============================================================================
# 3. Standalone PATCH Endpoint: Update `game_progresses` Status (Optional Direct Call)
# =============================================================================

router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game session's Completion"], 
)
DbSessionDep = Annotated[Session, Depends(get_db)]


@router.get(
    "/progress/incomplete",
    response_model=list[IncompleteCategoryProgressResponse],
    summary="Get the first incomplete game progress per ref_category for a child",
)
def get_incomplete_progress_per_category(
    child_id: Annotated[int, Query(gt=0, description="ID of the child")],
    db: DbSessionDep,
) -> list[IncompleteCategoryProgressResponse]:
    """
    Retrieves at most one incomplete game progress for each `ref_category` for the given `child_id`
    (taking the first / most recently updated incomplete game per category).
    Returns an empty list if none exist, and allows null fields if any relation is null.
    """
    try:
        stmt = (
            select(Game)
            .join(GameProgress, GameProgress.game_id == Game.id)
            .options(
                joinedload(Game.category).load_only(
                    RefCategory.id, RefCategory.name, RefCategory.img_url
                ),
                joinedload(Game.ref_game).load_only(
                    RefGame.id, RefGame.name
                ),
                joinedload(Game.progress).selectinload(GameProgress.contents).load_only(
                    GameContent.id, GameContent.status
                ),
            )
            .where(
                Game.child_id == child_id,
                Game.ref_category_id.is_not(None),
                GameProgress.status == GameProgressStatus.INCOMPLETE.value,
            )
            .order_by(Game.updated_at.desc(), Game.id.desc())
        )
        games = db.scalars(stmt).unique().all()
    except ProgrammingError:
        # Fallback if optional columns (e.g. ref_category.img_url or game.updated_at) do not exist in DB
        db.rollback()
        fallback_stmt = (
            select(Game)
            .options(
                load_only(Game.id, Game.child_id, Game.ref_game_id, Game.ref_category_id, Game.created_at),
                joinedload(Game.category).load_only(RefCategory.id, RefCategory.name),
                joinedload(Game.ref_game).load_only(RefGame.id, RefGame.name),
                joinedload(Game.progress).selectinload(GameProgress.contents).load_only(
                    GameContent.id, GameContent.status
                ),
            )
            .join(GameProgress, GameProgress.game_id == Game.id)
            .where(
                Game.child_id == child_id,
                Game.ref_category_id.is_not(None),
                GameProgress.status == GameProgressStatus.INCOMPLETE.value,
            )
            .order_by(GameProgress.game_at.desc(), Game.id.desc())
        )
        games = db.scalars(fallback_stmt).unique().all()

    seen_categories: set[int] = set()
    results: list[IncompleteCategoryProgressResponse] = []

    for game in games:
        if game.ref_category_id is None or game.ref_category_id in seen_categories:
            continue
        seen_categories.add(game.ref_category_id)

        contents = (game.progress.contents if game.progress else None) or []
        total_count = len(contents)
        completed_count = sum(
            1
            for c in contents
            if str(c.status) == GameContentStatus.COMPLETED.value
            or c.status == GameContentStatus.COMPLETED
        )

        cat_dict = None
        if game.category is not None:
            cat_img = game.category.__dict__.get("img_url")
            cat_dict = IncompleteCategoryRefCategoryInfo(
                id=game.category.id,
                name=game.category.name,
                image_url=cat_img,
            )

        game_updated = (
            game.__dict__.get("updated_at")
            or game.__dict__.get("created_at")
            or (game.progress.game_at if game.progress else None)
        )

        results.append(
            IncompleteCategoryProgressResponse(
                ref_category=cat_dict,
                ref_game=(
                    IncompleteCategoryRefGameInfo(
                        id=game.ref_game.id,
                        name=game.ref_game.name,
                    )
                    if game.ref_game
                    else None
                ),
                game=IncompleteCategoryGameInfo(
                    id=game.id,
                    updated_date=game_updated,
                ),
                game_content=IncompleteCategoryGameContentSummary(
                    completed_count=completed_count,
                    total_count=total_count,
                ),
            )
        )

    return results

@router.patch(
    "/{game_id}/progress",
    # tags=["Game Completion (POST & PATCH)"],
)
def patch_game_progress_status(
    game_id: Annotated[int, Path(gt=0, description="ID from table 'game'")],
    db: DbSessionDep,
) -> GameProgressResponse:
    """
    Standalone PATCH endpoint that uses the same `complete_game_progress_helper`
    to transition `game_progresses.status` from 'incomplete' to 'completed'.
    """
    stmt = select(GameProgress).where(GameProgress.game_id == game_id)
    progress = db.scalar(stmt)
    if not progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"game_progresses for game_id={game_id} not found.",
        )

    updated_progress = complete_game_progress_helper(db=db, progress=progress)
    db.commit()
    db.refresh(updated_progress)
    return GameProgressResponse.model_validate(updated_progress)

def complete_game_progress_helper(
    db: Session,
    progress: GameProgress,
    allow_already_completed: bool = False,
) -> GameProgress:
    """
    Enforces the transition check ('incomplete' -> 'completed') on `game_progresses`
    and updates its status. Raises 409 Conflict if already 'completed' (unless allow_already_completed is True).
    """
    current_status = str(progress.status).strip().lower() if progress.status else ""
    if current_status == GameProgressStatus.COMPLETED.value:
        if allow_already_completed:
            return progress
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Invalid status transition for game_progresses id={progress.id}: "
                f"current status is '{progress.status}', expected 'incomplete'."
            ),
        )

    if current_status != GameProgressStatus.INCOMPLETE.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Invalid status transition for game_progresses id={progress.id}: "
                f"current status is '{progress.status}', expected 'incomplete'."
            ),
        )

    progress.status = GameProgressStatus.COMPLETED.value
    print(f"CHECK : Game Progress Updated to : {progress.status}")
    return progress
