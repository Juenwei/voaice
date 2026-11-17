import os
from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Path, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload, selectinload
from sqlalchemy.orm.attributes import flag_modified

from app.database import get_db
from app.schemas.games.GameRequest import (
    GameContentPatchItem,
    GameContentBatchPatchRequest,
    WordEvaluationInput,
)
from app.schemas.games.SodaJsonSchema import SodaErrorEntry
from app.schemas.games.GameResponse import GameContentResponse
from app.models.games.GameContentModel import GameContent, ContentsWord, ContentWordPhoneme
from app.services.CalculateService import CalculateScoreService

API_PREFIX = os.getenv("API_PREFIX", "/api/v1")

router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game session's Content"],
)

DbSessionDep = Annotated[Session, Depends(get_db)]


# =============================================================================
# Helper 1: State Transition Guard (Raises 409 Conflict if invalid)
# =============================================================================
def validate_status_transition(
    game_content_id: int,
    current_status_str: str,
    target_status_str: str,
) -> None:
    """
    Allowed transitions:
    - incomplete -> incomplete (Failed Attempts 1-4 incremental persistence)
    - incomplete -> completed  (Passing Attempt 1-5)
    - incomplete -> skipped    (Manual skip at Attempt 3-4 or Auto-skip at Attempt 5)
    - skipped    -> incomplete (Retrying a skipped level at end of queue, failed attempt)
    - skipped    -> skipped    (Retrying a skipped level and skipping again)
    - skipped    -> completed  (Retrying a skipped level and passing)
    Blocks any overwrite of 'completed' (raises 409 Conflict).
    """
    curr = current_status_str.strip().lower()
    tgt = target_status_str.strip().lower()

    if curr == "completed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot transition game_content id={game_content_id} "
                f"from status '{current_status_str}' to '{target_status_str}': "
                "completed levels cannot be overwritten."
            ),
        )

    is_allowed = (
        curr in ("incomplete", "skipped")
        and tgt in ("incomplete", "skipped", "completed")
    )

    if not is_allowed:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot transition game_content id={game_content_id} "
                f"from status '{current_status_str}' to '{target_status_str}'."
            ),
        )


# =============================================================================
# Helper 2: Append SODA Errors (Capped at 3, Unique Attempt Numbers)
# =============================================================================
def append_soda_errors_to_word(
    target_word_row: ContentsWord,
    incoming_errors: list[SodaErrorEntry] | None,
    recovered_flag: bool = False,
) -> None:
    """
    Appends incoming SODA error entries to `target_word_row.soda_errors` ONLY if:
    - `len(existing) < 3`
    - `err.attempt` is not already present in `existing`
    """
    existing: list[dict[str, Any]] = [
        dict(e) for e in (target_word_row.soda_errors or []) if isinstance(e, dict)
    ]

    if incoming_errors:
        existing_attempts = {e.get("attempt") for e in existing}
        for err in incoming_errors:
            if len(existing) >= 3:
                break
            if err.attempt not in existing_attempts:
                entry_dict = err.model_dump()
                entry_dict["recovered"] = recovered_flag
                existing.append(entry_dict)
                existing_attempts.add(err.attempt)

    target_word_row.soda_errors = existing if existing else None
    flag_modified(target_word_row, "soda_errors")


# =============================================================================
# Helper 3: Cross-Field Consistency Validation (Raises 422 Unprocessable Entity)
# =============================================================================
def validate_cross_field_consistency(
    game_content_id: int,
    item: GameContentPatchItem,
    db_words: list[ContentsWord],
) -> list[tuple[ContentsWord, WordEvaluationInput]]:
    """
    Validates business rules across item, words, and soda_errors:
    - Verifies len(soda_errors) <= 3 and unique attempt numbers per word (<= tried_attempts).
    - When status == 'completed':
        * Requires valid numeric pcc_score (0..100) on every word.
        * Matches all DB words 1-to-1 (case-insensitive).
    - When status == 'skipped':
        * Requires tried_attempts >= 3 (Skip locked before 3 attempts).
    - When status == 'incomplete':
        * Pairs any provided words to record the failed attempt's SODA error.
    """
    is_completed = item.status == "completed"
    is_skipped = item.status == "skipped"

    # 1. Per-word soda_errors checks
    for word_in in item.words:
        soda_errors = word_in.soda_errors or []

        if len(soda_errors) > 3:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Word '{word_in.word}' has more than 3 soda_errors (max 3 allowed).",
            )

        if soda_errors:
            attempts = [e.attempt for e in soda_errors]
            if len(attempts) != len(set(attempts)):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Word '{word_in.word}' has duplicate attempt numbers in soda_errors: {attempts}. "
                        "Only 1 error per attempt is allowed."
                    ),
                )

            for e in soda_errors:
                if e.attempt > item.tried_attempts:
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=(
                            f"Word '{word_in.word}' has soda error with attempt={e.attempt}, "
                            f"which exceeds tried_attempts={item.tried_attempts}."
                        ),
                    )

    # 2. Status-specific high level rules
    if is_completed:
        if len(item.words) != len(db_words):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=(
                    f"Word count mismatch for game_content_id={game_content_id}: "
                    f"expected {len(db_words)} word(s) {[w.word for w in db_words]}, "
                    f"but received {len(item.words)} word(s)."
                ),
            )

        available_db_words: dict[str, list[ContentsWord]] = {}
        for w in db_words:
            key = w.word.strip().lower()
            available_db_words.setdefault(key, []).append(w)

        validated_pairs: list[tuple[ContentsWord, WordEvaluationInput]] = []
        for word_in in item.words:
            if word_in.pcc_score is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Word '{word_in.word}' in game_content_id={game_content_id} "
                        "must provide a numeric pcc_score (0-100) when status is 'completed'."
                    ),
                )

            lookup_key = word_in.word.strip().lower()
            matching_rows = available_db_words.get(lookup_key, [])
            if not matching_rows:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        f"Word '{word_in.word}' does not match any remaining word in contents_word "
                        f"for game_content_id={game_content_id}. Expected words: {[w.word for w in db_words]}."
                    ),
                )
            matched_db_word = matching_rows.pop(0)
            validated_pairs.append((matched_db_word, word_in))

        return validated_pairs

    if is_skipped and item.tried_attempts < 3:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                "Skip is locked before 3 attempts. "
                f"tried_attempts must be at least 3 when status is 'skipped' (received {item.tried_attempts})."
            ),
        )

    # Pair any words provided in payload for error recording (for 'incomplete' or 'skipped')
    available_db_words = {}
    for w in db_words:
        key = w.word.strip().lower()
        available_db_words.setdefault(key, []).append(w)

    validated_pairs = []
    for word_in in item.words:
        lookup_key = word_in.word.strip().lower()
        matching_rows = available_db_words.get(lookup_key, [])
        if matching_rows:
            matched_db_word = matching_rows.pop(0)
            validated_pairs.append((matched_db_word, word_in))

    return validated_pairs


# =============================================================================
# Helper 4: Apply Update to 1 `game_contents` Row and Its `contents_word` Rows
# =============================================================================
def process_single_game_content_patch(
    db: Session,
    game_content_id: int,
    item: GameContentPatchItem,
) -> GameContent:
    game_content = db.get(GameContent, game_content_id)
    if not game_content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"game_contents with id={game_content_id} not found in database",
        )

    # 1. State transition check (raises 409 Conflict if invalid)
    validate_status_transition(
        game_content_id=game_content_id,
        current_status_str=game_content.status,
        target_status_str=item.status,
    )

    db_words = list(game_content.words)
    if not db_words:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"No contents_word rows exist in database for game_content_id={game_content.id}.",
        )

    # 2. Cross-field consistency validation (raises 422 Unprocessable Entity if invalid)
    validated_pairs = validate_cross_field_consistency(
        game_content_id=game_content_id,
        item=item,
        db_words=db_words,
    )

    # 3. Apply updates based on target status
    if item.status == "incomplete":
        for target_word_row, word_in in validated_pairs:
            append_soda_errors_to_word(
                target_word_row=target_word_row,
                incoming_errors=word_in.soda_errors,
                recovered_flag=False,
            )

        game_content.tried_attempts = item.tried_attempts
        if game_content.status.strip().lower() != "skipped":
            game_content.status = "incomplete"
        return game_content

    elif item.status == "skipped":
        for target_word_row, word_in in validated_pairs:
            append_soda_errors_to_word(
                target_word_row=target_word_row,
                incoming_errors=word_in.soda_errors,
                recovered_flag=False,
            )

        for db_word in db_words:
            if db_word.soda_errors:
                db_word.soda_errors = [
                    {**entry, "recovered": False}
                    for entry in db_word.soda_errors
                    if isinstance(entry, dict)
                ]
                flag_modified(db_word, "soda_errors")
            db_word.pcc_score = 0

        game_content.status = "skipped"
        game_content.tried_attempts = item.tried_attempts
        game_content.sentence_pcc_score = 0.00
        return game_content

    elif item.status == "completed":
        for target_word_row, word_in in validated_pairs:
            if word_in.soda_errors:
                append_soda_errors_to_word(
                    target_word_row=target_word_row,
                    incoming_errors=word_in.soda_errors,
                    recovered_flag=True,
                )

            if target_word_row.soda_errors:
                target_word_row.soda_errors = [
                    {**entry, "recovered": True}
                    for entry in target_word_row.soda_errors
                    if isinstance(entry, dict)
                ]
                flag_modified(target_word_row, "soda_errors")

            target_word_row.pcc_score = word_in.pcc_score

        avg_pcc = CalculateScoreService.calculate_avg_pcc(
            [word_in.pcc_score for _, word_in in validated_pairs]
        )
        game_content.status = "completed"
        game_content.tried_attempts = item.tried_attempts
        game_content.sentence_pcc_score = avg_pcc
        return game_content
    return game_content


# =============================================================================
# Endpoint: GET /api/v1/games/content/{game_content_id}
# =============================================================================
@router.get(
    "/content/{game_content_id}",
    summary="Get a single game content level by game_content_id",
)
def get_game_content_by_id(
    game_content_id: Annotated[int, Path(gt=0, description="ID from table 'game_contents'")],
    db: DbSessionDep,
) -> GameContentResponse:
    """
    Retrieves a single `game_contents` row along with its `contents_word` and `contentword_phoneme` rows.
    """
    stmt = (
        select(GameContent)
        .options(
            selectinload(GameContent.words)
            .selectinload(ContentsWord.phoneme_links)
            .joinedload(ContentWordPhoneme.phoneme)
        )
        .where(GameContent.id == game_content_id)
    )
    game_content = db.scalar(stmt)
    if not game_content:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"game_contents with id={game_content_id} not found in database",
        )
    return GameContentResponse.model_validate(game_content)


# =============================================================================
# Endpoint: PATCH /api/v1/games/content/{game_content_id}
# =============================================================================
@router.patch(
    "/content/{game_content_id}",
    summary="Update level completion status, tried_attempts, and SODA errors for a game content",
)
def patch_game_content(
    game_content_id: Annotated[int, Path(gt=0, description="ID from table 'game_contents'")],
    payload: GameContentPatchItem,
    db: DbSessionDep,
) -> GameContentResponse:
    """
    Updates a single `game_contents` row and its associated `contents_word` rows.
    """
    updated_content = process_single_game_content_patch(
        db=db,
        game_content_id=game_content_id,
        item=payload,
    )

    print(f"CHECK : patching game_content (id : {game_content_id}) ,(word : {updated_content.sentence}) Status : {updated_content.status}")

    db.commit()
    db.refresh(updated_content)
    return GameContentResponse.model_validate(updated_content)


@router.patch(
    "/content/batch",
    summary="Batch update multiple game contents in one atomic transaction",
)
def patch_game_contents_batch(
    payload: GameContentBatchPatchRequest,
    db: DbSessionDep,
) -> list[GameContentResponse]:
    """
    Batch endpoint: updates multiple `game_content_id` items in one atomic transaction.
    """
    updated_list: list[GameContent] = []
    for item in payload.items:
        updated_content = process_single_game_content_patch(
            db=db,
            game_content_id=item.game_content_id,
            item=item,
        )
        updated_list.append(updated_content)

    db.commit()
    for content in updated_list:
        db.refresh(content)

    return [GameContentResponse.model_validate(c) for c in updated_list]
