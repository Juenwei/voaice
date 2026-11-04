import json
import os
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.orm import Session 

from app.database import get_db
from app.schemas.games.SodaJsonSchema import SodaErrorDetail
from app.schemas.games.GameRequest import GameContentPatchRequest, GameContentBatchPatchRequest, WordEvaluationInput
from app.schemas.games.GameResponse import GameContentResponse
from app.models.games.GameContentModel import GameContent, ContentsWord
from app.components.games.enums.GameStatus import GameContentStatus

API_PREFIX = os.getenv("API_PREFIX")

# app = FastAPI(title="voAIce Game Backend", version="1.0.0")
router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game session's Content"],  # Groups these routes together in Swagger UI
)


DbSessionDep = Annotated[Session, Depends(get_db)]

# Helper Function 1 Status Transition Guard (Raises 409 Conflict if invalid)
def validate_status_transition(
    game_content_id : int,
    current_status : str,
    target_status: GameContentStatus,
) -> None: 
    """
    Allowed transitions:
    - incomplete -> skipped | completed
    - skipped    -> completed
    All other transitions raise 409 Conflict.
    """
    try:
        current_status = GameContentStatus(current_status)
    except ValueError as ex: 
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"You cannot overite those record already completed, game_contents id={game_content_id} has unrecognized current status "
            ),
        )

    # Set up the condition of overwrite the status
    is_allowed = (
        (
            current_status == GameContentStatus.INCOMPLETE
            and target_status in (GameContentStatus.SKIPPED ,GameContentStatus.COMPLETED)
        )
        or
        (
            current_status == GameContentStatus.SKIPPED
            and target_status == GameContentStatus.COMPLETED
        )
    )

    if not is_allowed: 
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Invalid Condition for owerite game_content's status (id : {game_content_id}), "
                f"cannot overwrite status '{current_status.value}' with '{target_status.value}'."
            )
        )

# Helper 2 : Apply Update to 1 `game_contents` Row and Its `contents_word` Rows
def process_single_game_content_patch(
    db : Session,
    item : GameContentPatchRequest,
) -> GameContent:
  
    game_content = db.get(GameContent, item.game_content_id)
    if not game_content: 
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"game_contents with id={item.game_content_id} not found in database"
        )

    # 2.1 Call helper for Check status transition rules (raises 409 Conflict if disallowed)
    validate_status_transition(
        game_content_id=item.game_content_id,
        target_status=item.status,
        current_status=game_content.status
    )

    # Null Check for the words under the game_content
    db_words = list(game_content.words)
    if not db_words:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"No contents_word rows exist in database for game_content_id={game_content.id}.",
        )
    
    # 2.2 Handle 'skipped' (Only reachable when current status is 'incomplete')
    if item.status == GameContentStatus.SKIPPED:
        for db_word in db_words:
            db_word.substitution = None
            db_word.addition = None
            db_word.distortion = None
            db_word.omission = None
            db_word.pcc_score = 0

        game_content.status = GameContentStatus.SKIPPED.value
        game_content.tried_attempts = item.tried_attempts
        game_content.sentence_pcc_score = 0
        return game_content

    #2.3 Handle 'completed' (Reachable from 'incomplete' or 'skipped')
    if len(item.words) != len(db_words):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Word count mismatch for game_content_id={game_content.id}: "
                    f"expected {len(db_words)} word(s) {[w.word for w in db_words]}, "
                    f"but received {len(item.words)} word(s)."
                ),
            )

    # Build case-insensitive lookup queue of DB rows: {"apple": [ContentsWord, ...]}
    available_db_words: dict[str, list[ContentsWord]] = {}
    for w in db_words:
        key = w.word.strip().lower()
        available_db_words.setdefault(key, []).append(w)

    # Pair each validated input with its matching DB row before mutating any data
    validated_pairs: list[tuple[ContentsWord, WordEvaluationInput]] = []

    for word_in in item.words:
        if word_in.pcc_score is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Word '{word_in.word}' in game_content_id={game_content.id} "
                    f"must provide a numeric pcc_score when status is 'completed'."
                ),
            )

        lookup_key = word_in.word.strip().lower()
        matching_rows = available_db_words.get(lookup_key, [])

        if not matching_rows:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Word '{word_in.word}' does not match any remaining word in contents_word "
                    f"for game_content_id={game_content.id}. Expected words: {[w.word for w in db_words]}."
                ),
            )

        # Pop the matched DB row so every DB word in the sentence is matched 1-to-1
        matched_db_word = matching_rows.pop(0)
        validated_pairs.append((matched_db_word, word_in))

    # 4. All validations passed -> Perform the updates on `contents_word`
    total_pcc = 0
    for target_word_row, word_in in validated_pairs:
        target_word_row.substitution = (
            word_in.substitution.model_dump() if word_in.substitution is not None else None
        )
        target_word_row.addition = (
            word_in.addition.model_dump() if word_in.addition is not None else None
        )
        target_word_row.distortion = (
            word_in.distortion.model_dump() if word_in.distortion is not None else None
        )
        target_word_row.omission = (
            word_in.omission.model_dump() if word_in.omission is not None else None
        )
        target_word_row.pcc_score = word_in.pcc_score
        total_pcc += word_in.pcc_score or 0

    # 5. Calculate average sentence_pcc_score and update `game_contents`
    avg_pcc = float(total_pcc) / float(len(validated_pairs))
    game_content.status = GameContentStatus.COMPLETED.value
    game_content.tried_attempts = item.tried_attempts
    game_content.sentence_pcc_score = avg_pcc

    return game_content

@router.patch(
    "/content",
    # tags=["Level Completion (PATCH)"],
)
def patch_game_content(
    payload: GameContentPatchRequest,
    db: DbSessionDep,
) -> GameContentResponse:
    """
    Updates a single `game_contents` row and its `contents_word` rows
    using `game_content_id` inside the JSON payload body.
    """
    updated_content = process_single_game_content_patch(db=db, item=payload)
    db.commit()
    db.refresh(updated_content)
    return GameContentResponse.model_validate(updated_content)


@router.patch(
    "/content/batch",
    # tags=["Level Completion (PATCH)"],
)
def patch_game_contents_batch(
    payload: GameContentBatchPatchRequest,
    db: DbSessionDep,
) -> list[GameContentResponse]:
    """
    Future-ready batch endpoint: updates multiple `game_content_id` items
    in one atomic transaction. If any item fails validation or 409 Conflict,
    the entire batch rolls back cleanly.
    """
    updated_list: list[GameContent] = []
    for item in payload.items:
        updated_content = process_single_game_content_patch(db=db, item=item)
        updated_list.append(updated_content)

    db.commit()
    for content in updated_list:
        db.refresh(content)

    return [GameContentResponse.model_validate(c) for c in updated_list]    

