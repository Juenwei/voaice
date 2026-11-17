import os
from typing import Annotated

from fastapi import Depends, APIRouter, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.components.games.enums.GameStatus import GameContentStatus, GameProgressStatus
from app.components.games.GameProgressController import complete_game_progress_helper
from app.schemas.games.GameResponse import GameCompletionResponse, GameProgressResponse
from app.models.games.GameModel import GameProgress, Game, GameCompletion
from app.models.games.GameContentModel import GameContent
from app.services.CalculateService import (
    CalculateScoreService,
    is_soda_error_present,
    to_percentage_0_100,
)

API_PREFIX = os.getenv("API_PREFIX", "/api/v1")

# app = FastAPI(title="voAIce Game Backend", version="1.0.0")
router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game Progress and Completion"],  # Groups these routes together in Swagger UI
)
DbSessionDep = Annotated[Session, Depends(get_db)]

# =============================================================================
# 1. POST Endpoint: Create `game_completions` & Auto-Complete `game_progresses`
# =============================================================================

@router.post(
    "/{game_id}/completions",
    status_code=status.HTTP_201_CREATED,
    # tags=["Game Completion (POST & PATCH)"],
)
def create_game_completion(
    game_id: Annotated[int, Path(gt=0, description="ID from table 'game'")],
    db: DbSessionDep,
) -> GameCompletionResponse:
    """
    Creates the `game_completions` row for a given `game_id` and calls the helper
    to patch `game_progresses.status` to 'completed' in one atomic transaction.
    """
    stmt = (
        select(Game)
        .options(
            joinedload(Game.progress)
            . joinedload(GameProgress.completion),
            joinedload(Game.progress)
            .selectinload(GameProgress.contents)
            .selectinload(GameContent.words),
        )
        .where(Game.id == game_id)
    )

    game = db.scalar(stmt)
    if not game or not game.progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Game with id={game_id} (or its game_progresses row) not found.",
        )

    progress = game.progress

    # Check if a completion record already exists for this game_progresses_id
    if progress.completion is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"game_completions record already exists for game_id={game_id}.",
        )

    contents = list(progress.contents)
    if not contents:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"No game_contents found for game_id={game_id}.",
        )

    # Rule 3: Raise error if any game_contents row is still 'incomplete'
    incomplete_ids = [
        c.id for c in contents if c.status == GameContentStatus.INCOMPLETE.value
    ]
    if incomplete_ids:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot complete game_id={game_id}: game_contents with id(s) "
                f"{incomplete_ids} are still 'incomplete'."
            ),
        )

    # Accumulate SODA occurrences and calculate percentages via CalculateScoreService
    soda_summary = CalculateScoreService.calculate_soda_from_contents(contents)
    total_words = soda_summary["total_words"]

    if total_words == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"No contents_word records found across game_contents for game_id={game_id}.",
        )

    # Rule 1 & 4: SODA Percentage (0 to 100) = (occurrences / total_words) * 100
    avg_substitution = soda_summary["avg_substitution"]
    avg_omission = soda_summary["avg_omission"]
    avg_distortion = soda_summary["avg_distortion"]
    avg_addition = soda_summary["avg_addition"]
    accumulated_sentence_pcc = soda_summary["accumulated_sentence_pcc"]

    # Average tried_attempts across game_contents under this game_id,
    # excluding 'skipped' levels from both numerator and denominator
    # (NULL tried_attempts counts as 0; all-skipped game yields 0.00)
    attempted_contents = [
        c for c in contents if c.status != GameContentStatus.SKIPPED.value
    ]
    total_tried_attempts = sum((c.tried_attempts or 0) for c in attempted_contents)
    avg_tried_attempt = (
        round(total_tried_attempts / len(attempted_contents), 2)
        if attempted_contents
        else 0.00
    )

    # Rule 2: Overall Score Percentage (0 to 100)
    # Formula: (accumulated sentence_pcc_score / (number of game_contents * 100)) * 100
    max_possible_score = len(contents) * 100
    avg_score = to_percentage_0_100(accumulated_sentence_pcc, max_possible_score)

    # Rule 5: Call the helper function to enforce transition check and mark progress 'completed'
    complete_game_progress_helper(db=db, progress=progress, allow_already_completed=True)
    db.add(progress)

    # Insert new row into `game_completions`
    new_completion = GameCompletion(
        game_progress_id=progress.id,
        ovr_substitution=avg_substitution,
        ovr_omission=avg_omission,
        ovr_distortion=avg_distortion,
        ovr_addition=avg_addition,
        ovr_score=avg_score,
        avg_tried_attempt=avg_tried_attempt,
    )
    db.add(new_completion)
    db.commit()
    db.refresh(new_completion)

    return GameCompletionResponse.model_validate(new_completion)

