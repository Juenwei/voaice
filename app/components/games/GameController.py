import json
import os

from fastapi import APIRouter, Depends, HTTPException, status, Path,Query
from datetime import datetime
from typing import Annotated
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.schemas.games.GameResponse import GameStartResponse, GameContentResponse, GameProgressResponse, GameListOverviewResponse
from app.schemas.games.GameRequest import GameStartRequest
from app.schemas.games.QuestionParserSchema import ExtractedWordItem

from app.models.RefGameModel import RefGame
from app.models.RefCategoryModel import RefCategory
from app.models.games.PhonemeModel import Phoneme
from app.models.games.GameModel import Game,GameProgress
from app.models.games.GameContentModel import GameContent, ContentsWord, ContentWordPhoneme

from app.components.games.enums.GameStatus import GameContentStatus, GameProgressStatus
from app.services.TextToSpeechService import (
    ResolvedWordAudio,
    resolve_existing_level_items_audio,
)

API_PREFIX = os.getenv("API_PREFIX")

# app = FastAPI(title = "VoAIce Game Backend")
DbSessionDep = Annotated[Session, Depends(get_db)]
router = APIRouter(
    prefix=f"{API_PREFIX}/games",
    tags=["Handle Game Session"],  # Groups these routes together in Swagger UI
)

@router.post(
    "/start",
    status_code=status.HTTP_201_CREATED,
    # tags=["Start New Game (POST & GET)"],
)
def start_new_game_full(
    payload: GameStartRequest,
    db: DbSessionDep,
) -> GameStartResponse:
    """
    Creates a new game from `payload.generated_content` (`game` -> `game_progresses`
    -> `game_contents` -> `contents_word` -> `contentword_phoneme`) and returns
    `game_content_ids` (ordered: incomplete first, then skipped, excluding completed)
    so the frontend can immediately launch the first and subsequent levels.
    """
    ref_game = db.get(RefGame, payload.ref_game_id)
    if not ref_game:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"ref_game id={payload.ref_game_id} not found",
        )

    # Use payload.ref_category and payload.generated_content (ref_game.questions is no longer accessed)
    category_id = payload.ref_category
    phoneme_lookup = get_phoneme_lookup_map(db)

    # 0. Check Cloud Storage for existing 3-tier audio URLs by constructed file name (leaves missing URLs as None)
    try:
        resolved_audio = resolve_existing_level_items_audio(
            levels=payload.generated_content,
            speed=payload.speed,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unable to check existing audio in Cloud Storage during game initialization: {e}",
        )

    # 1. Create `game`
    new_game = Game(
        child_id=payload.child_id,
        ref_game_id=ref_game.id,
        ref_category_id=category_id,
    )
    db.add(new_game)
    db.flush()

    # 2. Create `game_progresses`
    new_progress = GameProgress(
        game_id=new_game.id,
        status=GameProgressStatus.INCOMPLETE.value,
        game_at=datetime.now(),
    )
    db.add(new_progress)
    db.flush()

    # 3. Create `game_contents`, `contents_word`, and `contentword_phoneme` with resolved (or NULL) audio URLs
    created_content_ids: list[int] = []
    for idx, level_item in enumerate(payload.generated_content):
        level_audio = resolved_audio[idx]
        new_content = GameContent(
            game_progress_id=new_progress.id,
            status=GameContentStatus.INCOMPLETE.value,
            sentence=level_item.sentence,
            img_url=level_item.img_url,
            video_url=level_item.video_url,
            sentence_audio_url=level_audio.sentence_audio_url,
            tried_attempts=0,
            sentence_pcc_score=None,
        )
        db.add(new_content)
        db.flush()
        created_content_ids.append(new_content.id)

        create_words_and_phonemes_for_content(
            db=db,
            game_content_id=new_content.id,
            words_list=level_item.words,
            phoneme_lookup=phoneme_lookup,
            words_audio=level_audio.words,
        )

    db.commit()
    db.refresh(new_game)

    return GameStartResponse(
        id=new_game.id,
        child_id=new_game.child_id,
        ref_game_id=new_game.ref_game_id,
        ref_category_id=new_game.ref_category_id,
        progress=GameProgressResponse(
            id=new_progress.id,
            game_id=new_progress.game_id,
            status=new_progress.status,
            game_at=new_progress.game_at,
        ),
        game_content_ids=created_content_ids,
    )

@router.get(
    "/{game_id}/resume",
    # tags=["Resume Game (GET)"],
)
def get_resume_game_session(
    game_id: Annotated[int, Path(gt=0, description="ID of the row in table 'game'")],
    db: DbSessionDep,
) -> GameStartResponse:
    """
    Retrieves related data across all 6 tables:
    `game` -> `game_progresses` -> `game_contents` -> `contents_word`
    -> `contentword_phoneme` -> `phonemes`.

    - Orders `game_contents` so 'incomplete' rows are resumed first, followed by 'skipped' rows at the end.
    - Returns all levels along with `resume_game_content_id`.
    - Raises 400 Bad Request if all levels in the game are already 'completed'.
    """
    stmt = (
        select(Game)
        .options(
            joinedload(Game.progress)
            .selectinload(GameProgress.contents)
            .selectinload(GameContent.words)
            .selectinload(ContentsWord.phoneme_links)
            .joinedload(ContentWordPhoneme.phoneme)
        )
        .where(Game.id == game_id)
    )

    game = db.scalar(stmt)
    if not game or not game.progress:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Game session with id={game_id} (or its game_progresses record) not found.",
        )

    all_contents = sorted(game.progress.contents, key=lambda c: c.id)
    if not all_contents:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No game_contents found for game_id={game_id}.",
        )

    # Separate rows by status (preserving id ASC order within each group)
    completed_rows = [
        c for c in all_contents if c.status == GameContentStatus.COMPLETED.value
    ]
    incomplete_rows = [
        c for c in all_contents if c.status == GameContentStatus.INCOMPLETE.value
    ]
    skipped_rows = [
        c for c in all_contents if c.status == GameContentStatus.SKIPPED.value
    ]

    # Rule 3: If all levels are already 'completed' (no incomplete and no skipped), raise 400
    remaining_queue = incomplete_rows + skipped_rows
    if not remaining_queue:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Game id={game_id} is already fully completed; no incomplete or skipped levels remain.",
        )

    # Rule 2: Resume all 'incomplete' rows first, then 'skipped' rows after all incomplete rows
    remaining_ids = [c.id for c in incomplete_rows] + [c.id for c in skipped_rows]

    # Rule 1: Return game_content_ids (ordered with incomplete first, skipped at the back) without full contents
    return GameStartResponse(
        id=game.id,
        child_id=game.child_id,
        ref_game_id=game.ref_game_id,
        ref_category_id=game.ref_category_id,
        progress=GameProgressResponse(
            id=game.progress.id,
            game_id=game.progress.game_id,
            status=game.progress.status,
            game_at=game.progress.game_at,
        ),
        game_content_ids=remaining_ids,
    )

@router.get(
    "/",
    # tags=["Browse Games (GET)"],
)
def get_incomplete_games_list(
    db: DbSessionDep,
    child_id: Annotated[
        int | None,
        Query(gt=0, description="Optional child_id to filter incomplete games"),
    ] = None,
) -> list[GameListOverviewResponse]:
    """
    Retrieves all incomplete game sessions (joined with `game_progresses`),
    ordered by newest first (`created_at DESC, id DESC`).
    Excludes `game_contents`, `contents_word`, and `phonemes` for fast browsing.
    """
    stmt = (
        select(
            Game.id.label("game_id"),
            Game.child_id,
            Game.ref_game_id,
            Game.ref_category_id,
            Game.created_at,
            GameProgress.id.label("progress_id"),
            GameProgress.status.label("progress_status"),
            GameProgress.game_at,
        )
        .join(GameProgress, GameProgress.game_id == Game.id)
        .where(GameProgress.status == GameProgressStatus.INCOMPLETE.value)
        .order_by(Game.created_at.desc(), Game.id.desc())
    )

    if child_id is not None:
        stmt = stmt.where(Game.child_id == child_id)

    rows = db.execute(stmt).mappings().all()
    return [GameListOverviewResponse.model_validate(row) for row in rows]

def get_phoneme_lookup_map(db: Session) -> dict[tuple[str, int], int]:
    """Loads all 88 phonemes into a dict: (phoneme_value, position) -> phoneme.id"""
    all_phonemes = db.scalars(select(Phoneme)).all()
    return {(p.phoneme_value, p.phoneme_position): p.id for p in all_phonemes}

def create_words_and_phonemes_for_content(
    db: Session,
    game_content_id: int,
    words_list: list[ExtractedWordItem],
    phoneme_lookup: dict[tuple[str, int], int],
    words_audio: list[ResolvedWordAudio] | None = None,
) -> list[ContentsWord]:
    """Inserts rows into `contents_word` (with resolved S3 audio URLs and NULL SODA/pcc_score) and `contentword_phoneme`."""
    created_words: list[ContentsWord] = []

    for w_idx, word_item in enumerate(words_list):
        # Format syllabus list ["Ap", "ple"] into string for VARCHAR(100) column
        syllabus_str = json.dumps(word_item.syllabus)
        word_audio = words_audio[w_idx] if words_audio and w_idx < len(words_audio) else None

        new_word = ContentsWord(
            game_content_id=game_content_id,
            word=word_item.word,
            syllabus=syllabus_str,
            audio_url=word_audio.audio_url if word_audio else None,
            syllable_audio_url=word_audio.syllable_audio_url if word_audio else None,
            soda_errors=None,
            pcc_score=None,
        )
        db.add(new_word)
        db.flush()  # Generates new_word.id

        for p_item in word_item.phonemes:
            resolved_phoneme_id = p_item.phoneme_id
            if resolved_phoneme_id is None:
                val = p_item.phoneme_value or ""
                pos = p_item.phoneme_position if p_item.phoneme_position is not None else 0
                key = (val, pos)
                resolved_phoneme_id = phoneme_lookup.get(key)
                if resolved_phoneme_id is None and "ː" in val:
                    resolved_phoneme_id = phoneme_lookup.get((val.replace("ː", ""), pos))

            if resolved_phoneme_id is None:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=(
                        f"Phoneme '{p_item.phoneme_value}' at position {p_item.phoneme_position} "
                        f"for word '{word_item.word}' not found in 'phonemes' table."
                    ),
                )

            new_word_phoneme = ContentWordPhoneme(
                contents_word_id=new_word.id,
                phoneme_seq_order=p_item.phoneme_seq_order,
                phoneme_id=resolved_phoneme_id,
            )
            db.add(new_word_phoneme)

        created_words.append(new_word)

    return created_words