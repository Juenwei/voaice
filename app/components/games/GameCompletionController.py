import os
from typing import Annotated

from fastapi import Depends, APIRouter, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload

from app.database import get_db
from app.components.games.enums.GameStatus import GameContentStatus, GameProgressStatus
from app.schemas.games.GameResponse import GameCompletionResponse, GameProgressResponse
from app.models.games.GameModel import GameProgress, Game, GameCompletion
from app.models.games.GameContentModel import GameContent

API_PREFIX = os.getenv("API_PREFIX")

# app = FastAPI(title="voAIce Game Backend", version="1.0.0")
router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game Progress and Completion"],  # Groups these routes together in Swagger UI
)
DbSessionDep = Annotated[Session, Depends(get_db)]

# =============================================================================
# 1. Helper Function: Transition `game_progresses.status` to 'completed'
# =============================================================================


def is_soda_error_present(soda_json: dict | None) -> bool:
    """Returns True (+1 occurrence) if the JSONB column is not NULL and exists == True."""
    return isinstance(soda_json, dict) and soda_json.get("exists") is True


def to_percentage_0_100(numerator: float, denominator: float) -> float:
    """Calculates (numerator / denominator) * 100 rounded to 2 decimal places (0.00 - 100.00)."""
    if denominator <= 0:
        return 0.00
    pct = (numerator / denominator) * 100
    return pct


# =============================================================================
# 2. POST Endpoint: Create `game_completions` & Auto-Complete `game_progresses`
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

    # Accumulate SODA occurrences across all words and sentence_pcc_score across all levels
    total_words = 0
    sub_count = 0
    omi_count = 0
    dis_count = 0
    add_count = 0
    accumulated_sentence_pcc = 0

    for content in contents:
        # Skipped levels have sentence_pcc_score = 0, naturally lowering the percentage
        level_score = content.sentence_pcc_score or 0
        accumulated_sentence_pcc += level_score

        for word in content.words:
            total_words += 1

            # Skipped levels have NULL SODA columns, so is_soda_error_present returns False
            if is_soda_error_present(word.substitution):
                sub_count += 1
            if is_soda_error_present(word.omission):
                omi_count += 1
            if is_soda_error_present(word.distortion):
                dis_count += 1
            if is_soda_error_present(word.addition):
                add_count += 1

    if total_words == 0:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"No contents_word records found across game_contents for game_id={game_id}.",
        )

    # Rule 1 & 4: SODA Percentage (0 to 100) = (occurrences / total_words) * 100
    total_words_dec = total_words
    avg_substitution = to_percentage_0_100(sub_count, total_words_dec)
    avg_omission = to_percentage_0_100(omi_count, total_words_dec)
    avg_distortion = to_percentage_0_100(dis_count, total_words_dec)
    avg_addition = to_percentage_0_100(add_count, total_words_dec)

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
    # complete_game_progress_helper(db=db, progress=progress)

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



# @router.patch(
#     "/{game_id}/progress",
#     tags=["Game Completion (POST & PATCH)"],
# )
# def patch_game_progress_status(
#     game_id: Annotated[int, Path(gt=0, description="ID from table 'game'")],
#     db: DbSessionDep,
# ) -> GameProgressResponse:
#     """
#     Standalone PATCH endpoint that uses the same `complete_game_progress_helper`
#     to transition `game_progresses.status` from 'incomplete' to 'completed'.
#     """
#     stmt = select(GameProgress).where(GameProgress.game_id == game_id)
#     progress = db.scalar(stmt)
#     if not progress:
#         raise HTTPException(
#             status_code=status.HTTP_404_NOT_FOUND,
#             detail=f"game_progresses for game_id={game_id} not found.",
#         )

#     updated_progress = complete_game_progress_helper(db=db, progress=progress)
#     db.commit()
#     db.refresh(updated_progress)
#     return GameProgressResponse.model_validate(updated_progress)