
import os
from datetime import date, datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.games import (
    Game,
    GameProgress,
    GameCompletion,
    GameContent,
    ContentsWord,
    ContentWordPhoneme,
    Phoneme,
)


# =========================================================
# SETTINGS
# =========================================================

API_PREFIX = os.getenv("API_PREFIX", "/api/v1").rstrip("/")
MALAYSIA_TZ = ZoneInfo("Asia/Kuala_Lumpur")
WEEKLY_GOAL = 7

router = APIRouter(
    prefix=API_PREFIX,
    tags=["child-practice"],
)


# =========================================================
# RESPONSE MODELS
# =========================================================

class PracticeDaysResponse(BaseModel):
    child_id: int
    practice_days: int
    goal_days: int
    week_start: date
    week_end: date


class WeeklyAnalyticsResponse(BaseModel):
    child_id: int
    week_start: date
    week_end: date
    words_practised: int
    practice_accuracy: float | None
    completed_sessions: int
    practice_days: int
    goal_days: int


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def get_malaysia_date(game_at: datetime) -> date:
    """
    Convert database timestamp into Malaysia local date.

    Naive timestamps are treated as UTC.
    """
    if game_at.tzinfo is None:
        game_at = game_at.replace(tzinfo=timezone.utc)

    return game_at.astimezone(MALAYSIA_TZ).date()


def get_week_dates(selected_date: date) -> tuple[date, date]:
    """Return Monday and Sunday for the selected week."""

    week_start = selected_date - timedelta(
        days=selected_date.weekday()
    )

    week_end = week_start + timedelta(days=6)

    return week_start, week_end


def get_all_practice_sessions(
    child_id: int,
    db: Session,
):
    """
    Retrieve ALL practice sessions for a child.

    Includes both completed and incomplete sessions.

    A GameProgress record is treated as a practice session.
    """

    query = (
        select(
            GameProgress.id,
            GameProgress.game_at,
        )
        .select_from(Game)
        .join(
            GameProgress,
            GameProgress.game_id == Game.id,
        )
        .where(
            Game.child_id == child_id
        )
    )

    return db.execute(query).all()


def get_completed_sessions(
    child_id: int,
    db: Session,
):
    """
    Retrieve completed game sessions only.

    A session is completed when a matching
    GameCompletion record exists.
    """

    query = (
        select(
            GameProgress.id,
            GameProgress.game_at,
        )
        .select_from(Game)
        .join(
            GameProgress,
            GameProgress.game_id == Game.id,
        )
        .join(
            GameCompletion,
            GameCompletion.game_progress_id == GameProgress.id,
        )
        .where(
            Game.child_id == child_id
        )
    )

    return db.execute(query).all()


def calculate_score(
    correct: int,
    attempted: int,
) -> float | None:
    """Calculate PCC accuracy as a percentage."""

    if attempted == 0:
        return None

    return round(
        correct / attempted * 100,
        2,
    )


# =========================================================
# 1. PRACTICE DAYS
# =========================================================

@router.get(
    "/practice-days/{child_id}",
    response_model=PracticeDaysResponse,
    summary="Get a child's practice days for the current week",
)
def get_practice_days(
    child_id: int = Path(gt=0),
    db: Session = Depends(get_db),
) -> PracticeDaysResponse:

    # Current week in Malaysia time.
    today = datetime.now(MALAYSIA_TZ).date()

    week_start, week_end = get_week_dates(today)

    # Retrieve ALL sessions, including incomplete games.
    practice_rows = get_all_practice_sessions(
        child_id,
        db,
    )

    unique_practice_dates = set()

    for row in practice_rows:

        if row.game_at is None:
            continue

        malaysia_date = get_malaysia_date(
            row.game_at
        )

        if week_start <= malaysia_date <= week_end:
            unique_practice_dates.add(malaysia_date)

    return PracticeDaysResponse(
        child_id=child_id,
        practice_days=len(unique_practice_dates),
        goal_days=WEEKLY_GOAL,
        week_start=week_start,
        week_end=week_end,
    )


# =========================================================
# 2. WEEKLY ANALYTICS
# =========================================================

@router.get(
    "/weekly-analytics/{child_id}",
    response_model=WeeklyAnalyticsResponse,
    summary="Get weekly dashboard analytics for a child",
)
def get_weekly_analytics(
    child_id: int = Path(gt=0),
    week_start: date = Query(
        ...,
        description="Monday date of the selected week (YYYY-MM-DD)",
    ),
    db: Session = Depends(get_db),
) -> WeeklyAnalyticsResponse:

    # Ensure selected week starts on Monday.
    if week_start.weekday() != 0:
        raise HTTPException(
            status_code=400,
            detail="week_start must be a Monday.",
        )

    week_end = week_start + timedelta(days=6)

    # -----------------------------------------------------
    # 1. Get ALL practice sessions in selected week
    # -----------------------------------------------------

    all_practice_rows = get_all_practice_sessions(
        child_id,
        db,
    )

    weekly_rows = [
        row
        for row in all_practice_rows
        if row.game_at is not None
        and week_start <= get_malaysia_date(row.game_at) <= week_end
    ]

    # -----------------------------------------------------
    # 2. Count unique practice sessions and days
    # -----------------------------------------------------

    progress_ids = list({
        row.id
        for row in weekly_rows
    })

    # Every session counts, including incomplete sessions.
    practice_dates = {
        get_malaysia_date(row.game_at)
        for row in weekly_rows
    }

    practice_days = len(practice_dates)

    # -----------------------------------------------------
    # 3. Count COMPLETED sessions separately
    # -----------------------------------------------------

    all_completed_rows = get_completed_sessions(
        child_id,
        db,
    )

    completed_sessions = len({
        row.id
        for row in all_completed_rows
        if row.game_at is not None
        and week_start <= get_malaysia_date(row.game_at) <= week_end
    })

    # -----------------------------------------------------
    # 4. Get words and phonemes from ALL practice sessions
    # -----------------------------------------------------

    unique_word_ids = set()

    correct_consonants = 0
    attempted_consonants = 0

    if progress_ids:

        details_query = (
            select(
                ContentsWord.id.label("word_id"),
                ContentsWord.soda_errors,
                Phoneme.phoneme_value,
                Phoneme.is_vowel,
            )
            .select_from(GameProgress)
            .join(
                GameContent,
                GameContent.game_progress_id == GameProgress.id,
            )
            .join(
                ContentsWord,
                ContentsWord.game_content_id == GameContent.id,
            )
            .outerjoin(
                ContentWordPhoneme,
                ContentWordPhoneme.contents_word_id == ContentsWord.id,
            )
            .outerjoin(
                Phoneme,
                Phoneme.id == ContentWordPhoneme.phoneme_id,
            )
            .where(
                GameProgress.id.in_(progress_ids)
            )
        )

        word_rows = db.execute(
            details_query
        ).mappings().all()

        for row in word_rows:

            # Count unique words practised.
            unique_word_ids.add(
                row["word_id"]
            )

            # Skip missing phoneme records.
            if row["phoneme_value"] is None:
                continue

            # Exclude vowels from PCC calculation.
            if row["is_vowel"]:
                continue

            attempted_consonants += 1

            phoneme_value = str(
                row["phoneme_value"]
            ).strip().strip("/").lower()

            raw_soda_errors = row["soda_errors"] or []

            has_error = False

            for error in raw_soda_errors:

                if not isinstance(error, dict):
                    continue

                target = str(
                    error.get("target") or ""
                ).strip().strip("/").lower()

                if target == phoneme_value:
                    has_error = True
                    break

            if not has_error:
                correct_consonants += 1

    # -----------------------------------------------------
    # 5. Calculate weekly practice accuracy
    # -----------------------------------------------------

    practice_accuracy = calculate_score(
        correct_consonants,
        attempted_consonants,
    )

    # -----------------------------------------------------
    # 6. Return weekly dashboard summary
    # -----------------------------------------------------

    return WeeklyAnalyticsResponse(
        child_id=child_id,
        week_start=week_start,
        week_end=week_end,
        words_practised=len(unique_word_ids),
        practice_accuracy=practice_accuracy,
        completed_sessions=completed_sessions,
        practice_days=practice_days,
        goal_days=WEEKLY_GOAL,
    )
