from collections import defaultdict
from collections.abc import Mapping
import os
from typing import Any

from fastapi import APIRouter, Depends, Path
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(prefix=f"{API_PREFIX}/analytics", tags=["analytics"])
UNLOCK_COMPLETION_THRESHOLD = 10
SODA_FIELDS = (
    ("substitution", "substitution"),
    ("omission", "omission"),
    ("distortion", "distortion"),
    ("addition", "addition"),
)


class SodaMetrics(BaseModel):
    substitution: float
    omission: float
    distortion: float
    addition: float


class PhonemeOccurrence(BaseModel):
    value: str
    position: int
    sequence_order: int
    error_types: list[str]


class AnalyticsWord(BaseModel):
    id: int
    word: str
    syllabus: str
    pcc_score: float | None
    correct_consonants: int
    attempted_consonants: int
    phonemes: list[PhonemeOccurrence]


class SyllabusGroup(BaseModel):
    syllabus: str
    score: float | None
    correct_consonants: int
    attempted_consonants: int
    words: list[AnalyticsWord]


class PhonemeMetric(BaseModel):
    value: str
    correct_occurrences: int
    attempted_occurrences: int
    accuracy: float | None


class Recommendation(BaseModel):
    id: int
    title: str
    subtitle: str
    iconName: str
    actionType: str
    target: str | None
    priority: str


class AnalyticsResponse(BaseModel):
    child_id: int
    total_games: int
    completed_games: int
    enrolled_programs: int
    total_programs: int
    completion_rate: float
    unlock_threshold: int
    unlocked: bool
    soda: SodaMetrics
    overall_pcc: float | None
    phoneme_targets: int
    phonemes: list[PhonemeMetric]
    groups: list[SyllabusGroup]
    insight: str
    recommendations: list[Recommendation]


SUMMARY_QUERY = text(
    """
    SELECT
        COUNT(DISTINCT gp.id) AS total_games,
        COUNT(DISTINCT gc.game_progress_id) AS completed_games,
        COUNT(DISTINCT g.ref_category_id) AS enrolled_programs,
        (SELECT COUNT(*) FROM ref_category) AS total_programs
    FROM game AS g
    LEFT JOIN game_progresses AS gp ON gp.game_id = g.id
    LEFT JOIN game_completions AS gc ON gc.game_progress_id = gp.id
    WHERE g.child_id = :child_id
    """
)

SODA_QUERY = text(
    """
    SELECT
        AVG(completion.avg_substitution) AS substitution,
        AVG(completion.avg_omission) AS omission,
        AVG(completion.avg_distortion) AS distortion,
        AVG(completion.avg_addition) AS addition
    FROM game AS g
    JOIN game_progresses AS progress ON progress.game_id = g.id
    JOIN game_completions AS completion
        ON completion.game_progress_id = progress.id
    WHERE g.child_id = :child_id
    """
)

DETAILS_QUERY = text(
    """
    SELECT
        word.id AS word_id,
        word.word,
        word.syllabus,
        word.pcc_score,
        word.substitution,
        word.addition,
        word.distortion,
        word.omission,
        phoneme.phoneme_value,
        phoneme.phoneme_position,
        phoneme.is_vowel,
        target.phoneme_seq_order
    FROM game AS g
    JOIN game_progresses AS progress ON progress.game_id = g.id
    JOIN game_completions AS completion
        ON completion.game_progress_id = progress.id
    JOIN game_contents AS content ON content.game_progress_id = progress.id
    JOIN contents_word AS word ON word.game_content_id = content.id
    LEFT JOIN contentword_phoneme AS target
        ON target.contents_word_id = word.id
    LEFT JOIN phonemes AS phoneme ON phoneme.id = target.phoneme_id
    WHERE g.child_id = :child_id
    ORDER BY word.syllabus NULLS LAST, word.word, word.id,
        target.phoneme_seq_order
    """
)


def _number(value: Any) -> float:
    return round(float(value), 2) if value is not None else 0.0


def _normalized_symbol(value: str) -> str:
    return value.strip().strip("/").strip().lower()


def _has_error(value: Any, phoneme: str) -> bool:
    if not isinstance(value, Mapping):
        return False
    normalized_phoneme = _normalized_symbol(phoneme)
    return any(
        flag is True and _normalized_symbol(str(symbol)) == normalized_phoneme
        for symbol, flag in value.items()
    )


def _score(correct: int, attempted: int) -> float | None:
    if attempted == 0:
        return None
    return round(correct / attempted * 100, 2)


def _recommendations(
    soda: dict[str, float],
    phonemes: list[PhonemeMetric],
    groups: list[SyllabusGroup],
) -> tuple[str, list[Recommendation]]:
    error_category = max(soda, key=soda.get)
    has_soda_errors = any(value > 0 for value in soda.values())
    weakest_phoneme = min(
        (item for item in phonemes if item.accuracy is not None),
        key=lambda item: item.accuracy,
        default=None,
    )
    weakest_group = min(
        (group for group in groups if group.score is not None),
        key=lambda group: group.score,
        default=None,
    )

    observations = (
        [f"{error_category} is the most frequent SODA error."]
        if has_soda_errors
        else ["No SODA error flags were recorded."]
    )
    if weakest_phoneme is not None and weakest_phoneme.accuracy is not None:
        observations.append(
            f"/{weakest_phoneme.value.strip('/')}/ has the lowest PCC "
            f"({weakest_phoneme.accuracy:.1f}%)."
        )
    if weakest_group is not None and weakest_group.score is not None:
        observations.append(
            f"{weakest_group.syllabus} syllable group has the lowest PCC "
            f"({weakest_group.score:.1f}%)."
        )

    recommendations: list[Recommendation] = []
    if (
        weakest_phoneme is not None
        and weakest_phoneme.accuracy is not None
        and weakest_phoneme.accuracy < 100
    ):
        recommendations.append(
            Recommendation(
                id=1,
                title=f"Practice /{weakest_phoneme.value.strip('/')}/",
                subtitle=(
                    f"Review this target sound in the {weakest_group.syllabus} "
                    "syllable group."
                    if weakest_group is not None
                    else "Review this target sound in the completed game words."
                ),
                iconName="Repeat",
                actionType="add",
                target=weakest_group.syllabus if weakest_group else None,
                priority="Highest error rate",
            )
        )
    if has_soda_errors:
        recommendations.append(
            Recommendation(
                id=len(recommendations) + 1,
                title=f"Review {error_category} errors",
                subtitle="Practice words containing the most frequent SODA error.",
                iconName="Activity",
                actionType="add",
                target=error_category,
                priority="Next step",
            )
        )

    return " ".join(observations), recommendations


@router.get(
    "/empty-preview",
    response_model=AnalyticsResponse,
    summary="Preview Analytics with no child activity",
)
def get_empty_analytics_preview(
    db: Session = Depends(get_db),
) -> AnalyticsResponse:
    """Run the standard analytics queries with a reserved negative child ID."""
    return get_child_analytics(child_id=-1, db=db)


@router.get(
    "/{child_id}",
    response_model=AnalyticsResponse,
    summary="Get development-only child game analytics",
)
def get_child_analytics(
    child_id: int = Path(gt=0),
    db: Session = Depends(get_db),
) -> AnalyticsResponse:
    """Return game analytics for a child ID.

    This endpoint is development-only until authentication and child ownership
    checks are implemented.
    """
    params = {"child_id": child_id}
    summary = db.execute(SUMMARY_QUERY, params).mappings().one()
    completion_count = int(summary["completed_games"] or 0)
    game_count = int(summary["total_games"] or 0)

    soda_row = db.execute(SODA_QUERY, params).mappings().one()
    soda = {
        name: _number(soda_row[column])
        for name, column in SODA_FIELDS
    }

    word_rows = db.execute(DETAILS_QUERY, params).mappings().all()
    grouped_words: dict[int, dict[str, Any]] = {}
    phoneme_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])

    for row in word_rows:
        word_id = int(row["word_id"])
        if word_id not in grouped_words:
            grouped_words[word_id] = {
                "id": word_id,
                "word": row["word"],
                "syllabus": row["syllabus"] or "Uncategorized",
                "stored_pcc_score": row["pcc_score"],
                "correct_consonants": 0,
                "attempted_consonants": 0,
                "phonemes": [],
            }

        if row["phoneme_value"] is None:
            continue

        phoneme_value = str(row["phoneme_value"])
        error_types = [
            name
            for name in ("substitution", "omission", "distortion", "addition")
            if _has_error(row[name], phoneme_value)
        ]
        occurrence = PhonemeOccurrence(
            value=phoneme_value,
            position=int(row["phoneme_position"]),
            sequence_order=int(row["phoneme_seq_order"]),
            error_types=error_types,
        )
        grouped_words[word_id]["phonemes"].append(occurrence)

        if row["is_vowel"]:
            continue

        totals = phoneme_totals[phoneme_value]
        totals[1] += 1
        grouped_words[word_id]["attempted_consonants"] += 1
        if error_types:
            continue
        totals[0] += 1
        grouped_words[word_id]["correct_consonants"] += 1

    groups_by_syllabus: dict[str, dict[str, Any]] = {}
    for word in grouped_words.values():
        word["pcc_score"] = _score(
            word["correct_consonants"], word["attempted_consonants"]
        )
        syllabus = word["syllabus"]
        if syllabus not in groups_by_syllabus:
            groups_by_syllabus[syllabus] = {
                "syllabus": syllabus,
                "correct_consonants": 0,
                "attempted_consonants": 0,
                "words": [],
            }
        group = groups_by_syllabus[syllabus]
        group["correct_consonants"] += word["correct_consonants"]
        group["attempted_consonants"] += word["attempted_consonants"]
        group["words"].append(
            AnalyticsWord(
                id=word["id"],
                word=word["word"],
                syllabus=syllabus,
                pcc_score=word["pcc_score"],
                correct_consonants=word["correct_consonants"],
                attempted_consonants=word["attempted_consonants"],
                phonemes=word["phonemes"],
            )
        )

    groups = [
        SyllabusGroup(
            syllabus=syllabus,
            score=_score(group["correct_consonants"], group["attempted_consonants"]),
            correct_consonants=group["correct_consonants"],
            attempted_consonants=group["attempted_consonants"],
            words=group["words"],
        )
        for syllabus, group in sorted(groups_by_syllabus.items())
    ]
    phonemes = [
        PhonemeMetric(
            value=value,
            correct_occurrences=totals[0],
            attempted_occurrences=totals[1],
            accuracy=_score(totals[0], totals[1]),
        )
        for value, totals in sorted(phoneme_totals.items())
    ]

    total_correct = sum(item.correct_occurrences for item in phonemes)
    total_attempted = sum(item.attempted_occurrences for item in phonemes)
    overall_pcc = _score(total_correct, total_attempted)
    insight, recommendations = _recommendations(soda, phonemes, groups)
    unlocked = completion_count >= UNLOCK_COMPLETION_THRESHOLD

    return AnalyticsResponse(
        child_id=child_id,
        total_games=game_count,
        completed_games=completion_count,
        enrolled_programs=int(summary["enrolled_programs"] or 0),
        total_programs=int(summary["total_programs"] or 0),
        completion_rate=_score(completion_count, game_count) or 0.0,
        unlock_threshold=UNLOCK_COMPLETION_THRESHOLD,
        unlocked=unlocked,
        soda=SodaMetrics(**soda),
        overall_pcc=overall_pcc,
        phoneme_targets=len(phonemes),
        phonemes=phonemes,
        groups=groups,
        insight=insight if completion_count else "Complete a game to see personalized analytics.",
        recommendations=recommendations if completion_count else [],
    )
