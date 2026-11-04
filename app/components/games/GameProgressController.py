import os
from typing import Annotated

from fastapi import Depends, APIRouter, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.components.games.enums.GameStatus import  GameProgressStatus
from app.schemas.games.GameResponse import GameProgressResponse
from app.models.games.GameModel import GameProgress

API_PREFIX = os.getenv("API_PREFIX")

# =============================================================================
# 3. Standalone PATCH Endpoint: Update `game_progresses` Status (Optional Direct Call)
# =============================================================================

router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game session's Completion"], 
)
DbSessionDep = Annotated[Session, Depends(get_db)]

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
) -> GameProgress:
    """
    Enforces the transition check ('incomplete' -> 'completed') on `game_progresses`
    and updates its status. Raises 409 Conflict if already 'completed'.
    """
    if progress.status != GameProgressStatus.INCOMPLETE.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Invalid status transition for game_progresses id={progress.id}: "
                f"current status is '{progress.status}', expected 'incomplete'."
            ),
        )

    progress.status = GameProgressStatus.COMPLETED.value
    return progress
