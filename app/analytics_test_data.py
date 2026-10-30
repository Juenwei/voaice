"""Opt-in local test endpoint that appends one Analytics demo game.

Removal checklist:
1. Remove this router from app/main.py (import and include_router).
2. Remove ENABLE_ANALYTICS_TEST_WRITES from app/database.py and .env.example.
3. Remove AnalyticsTestDataPanel.tsx and its import/render/callback in
   voaice-web/src/components/analysis-modules/AnalysisPage.tsx and
   voaice-web/src/pages/Analysis.tsx.
"""

from collections import defaultdict
from datetime import datetime, timezone
import json

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db, settings

router = APIRouter(prefix="/analytics-test-data", tags=["local analytics testing"])

DEMO_CHILD_ID = 2
DEMO_GAME_NAME = "Analytics Demo - Mock Only"
DEMO_CATEGORY_NAME = "Analytics Demo Category - Mock Only"
ERROR_CATEGORIES = ("substitution", "omission", "distortion", "addition")


class TestErrorFlags(BaseModel):
    substitution: list[str] = Field(default_factory=list)
    omission: list[str] = Field(default_factory=list)
    distortion: list[str] = Field(default_factory=list)
    addition: list[str] = Field(default_factory=list)


class TestSodaValues(BaseModel):
    substitution: float = Field(ge=0, le=100)
    omission: float = Field(ge=0, le=100)
    distortion: float = Field(ge=0, le=100)
    addition: float = Field(ge=0, le=100)


class AnalyticsTestSubmission(BaseModel):
    word: str = Field(min_length=1, max_length=100, pattern=r".*\S.*")
    syllables: int = Field(ge=1, le=20)
    phonemes: list[str] = Field(min_length=1, max_length=60)
    soda: TestSodaValues
    game_score: float = Field(ge=0, le=100)
    errors: TestErrorFlags = Field(default_factory=TestErrorFlags)


class AnalyticsTestResult(BaseModel):
    child_id: int
    game_id: int
    word_id: int
    message: str


def _next_id(db: Session, table: str) -> int:
    return int(
        db.execute(text(f'SELECT COALESCE(MAX(id), 0) + 1 FROM "{table}"'))
        .scalar_one()
    )


def _normalize(symbol: str) -> str:
    return symbol.strip().strip("/").strip().lower()


def _resolve_phonemes(
    db: Session, symbols: list[str]
) -> list[tuple[int, str, bool]]:
    rows = db.execute(
        text(
            """
            SELECT id, phoneme_value, phoneme_position, is_vowel
            FROM phonemes
            ORDER BY phoneme_position, id
            """
        )
    ).mappings()
    inventory: dict[str, list[dict[str, object]]] = defaultdict(list)
    for row in rows:
        inventory[_normalize(str(row["phoneme_value"]))].append(dict(row))

    normalized_symbols = [_normalize(symbol) for symbol in symbols]
    missing = sorted(
        {symbol for symbol in normalized_symbols if not inventory.get(symbol)}
    )
    if missing:
        raise HTTPException(
            status_code=422,
            detail=f"Phoneme(s) not found in the database inventory: {', '.join(missing)}",
        )

    consonant_indexes = [
        index
        for index, symbol in enumerate(normalized_symbols)
        if not any(bool(row["is_vowel"]) for row in inventory[symbol])
    ]
    resolved: list[tuple[int, str, bool]] = []
    for index, (symbol, original) in enumerate(zip(normalized_symbols, symbols)):
        candidates = inventory[symbol]
        is_vowel = any(bool(row["is_vowel"]) for row in candidates)
        if is_vowel:
            target = next(
                (row for row in candidates if bool(row["is_vowel"])), candidates[0]
            )
        else:
            position = (
                1
                if index == consonant_indexes[0]
                else 3
                if index == consonant_indexes[-1]
                else 2
            )
            target = next(
                (
                    row
                    for row in candidates
                    if not bool(row["is_vowel"])
                    and int(row["phoneme_position"]) == position
                ),
                next(row for row in candidates if not bool(row["is_vowel"])),
            )
        resolved.append((int(target["id"]), original.strip(), is_vowel))
    return resolved


@router.post("", response_model=AnalyticsTestResult, status_code=201)
def append_analytics_test_data(
    submission: AnalyticsTestSubmission,
    db: Session = Depends(get_db),
) -> AnalyticsTestResult:
    """Append one completed test game for demo child 2; never update/delete rows."""
    if not settings.ENABLE_ANALYTICS_TEST_WRITES:
        raise HTTPException(
            status_code=404,
            detail="Analytics test writes are disabled. Enable them only for local testing.",
        )

    with db.begin():
        symbols = [symbol.strip() for symbol in submission.phonemes]
        if any(not symbol for symbol in symbols):
            raise HTTPException(
                status_code=422, detail="Phoneme symbols cannot be empty."
            )
        resolved = _resolve_phonemes(db, symbols)
        target_consonants = {
            _normalize(symbol)
            for _, symbol, is_vowel in resolved
            if not is_vowel
        }

        word_errors: dict[str, dict[str, bool]] = {}
        for category in ERROR_CATEGORIES:
            flags = getattr(submission.errors, category)
            normalized_flags = {
                _normalize(symbol): symbol.strip() for symbol in flags
            }
            invalid_flags = sorted(set(normalized_flags) - target_consonants)
            if invalid_flags:
                raise HTTPException(
                    status_code=422,
                    detail=(
                        f"{category} flags must match consonants in the phoneme sequence: "
                        f"{', '.join(invalid_flags)}"
                    ),
                )
            word_errors[category] = {
                symbol: True for symbol in normalized_flags.values()
            }

        refs = db.execute(
            text(
                """
                SELECT
                    (SELECT id FROM ref_game WHERE name = :game_name LIMIT 1)
                        AS ref_game_id,
                    (SELECT id FROM ref_category WHERE name = :category_name LIMIT 1)
                        AS category_id
                """
            ),
            {
                "game_name": DEMO_GAME_NAME,
                "category_name": DEMO_CATEGORY_NAME,
            },
        ).mappings().one()
        if refs["ref_game_id"] is None or refs["category_id"] is None:
            raise HTTPException(
                status_code=409,
                detail="Run app.seed_analytics_mock once to create the local demo references.",
            )

        game_id = _next_id(db, "game")
        progress_id = _next_id(db, "game_progresses")
        completion_id = _next_id(db, "game_completions")
        content_id = _next_id(db, "game_contents")
        word_id = _next_id(db, "contents_word")
        now = datetime.now(timezone.utc).replace(tzinfo=None)

        db.execute(
            text(
                """
                INSERT INTO game (id, ref_game_id, ref_category_id, child_id)
                VALUES (:id, :ref_game_id, :category_id, :child_id)
                """
            ),
            {
                "id": game_id,
                "ref_game_id": refs["ref_game_id"],
                "category_id": refs["category_id"],
                "child_id": DEMO_CHILD_ID,
            },
        )
        db.execute(
            text(
                """
                INSERT INTO game_progresses (id, game_id, status, game_at)
                VALUES (:id, :game_id, 'completed', :game_at)
                """
            ),
            {"id": progress_id, "game_id": game_id, "game_at": now},
        )
        db.execute(
            text(
                """
                INSERT INTO game_completions (
                    id, game_progress_id, avg_subtitution, avg_omission,
                    avg_distortion, avg_addition, avg_score
                )
                VALUES (
                    :id, :progress_id, :substitution, :omission,
                    :distortion, :addition, :score
                )
                """
            ),
            {
                "id": completion_id,
                "progress_id": progress_id,
                **submission.soda.model_dump(),
                "score": submission.game_score,
            },
        )
        db.execute(
            text(
                """
                INSERT INTO game_contents (
                    id, game_progress_id, status, sentence,
                    tried_attempts, img_url
                )
                VALUES (
                    :id, :progress_id, 'completed', :sentence, 1, ''
                )
                """
            ),
            {
                "id": content_id,
                "progress_id": progress_id,
                "sentence": submission.word,
            },
        )
        db.execute(
            text(
                """
                INSERT INTO contents_word (
                    id, word, syllabus, pcc_score, game_content_id,
                    substitution, addition, distortion, omission
                )
                VALUES (
                    :id, :word, :syllables, NULL, :content_id,
                    CAST(:substitution AS jsonb),
                    CAST(:addition AS jsonb),
                    CAST(:distortion AS jsonb),
                    CAST(:omission AS jsonb)
                )
                """
            ),
            {
                "id": word_id,
                "word": submission.word.strip(),
                "syllables": str(submission.syllables),
                "content_id": content_id,
                **{
                    category: json.dumps(word_errors[category])
                    for category in ERROR_CATEGORIES
                },
            },
        )
        for sequence_order, resolved_phoneme in enumerate(resolved, start=1):
            db.execute(
                text(
                    """
                    INSERT INTO contentword_phoneme (
                        contents_word_id, phoneme_id, phoneme_seq_order
                    )
                    VALUES (:word_id, :phoneme_id, :sequence_order)
                    """
                ),
                {
                    "word_id": word_id,
                    "phoneme_id": resolved_phoneme[0],
                    "sequence_order": sequence_order,
                },
            )

    return AnalyticsTestResult(
        child_id=DEMO_CHILD_ID,
        game_id=game_id,
        word_id=word_id,
        message="Test game appended. Refreshing Analytics will include it.",
    )
