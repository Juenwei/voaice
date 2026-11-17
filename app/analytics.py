from collections import defaultdict
import json
import os
from typing import Any

from fastapi import APIRouter, Depends, Path
from pydantic import BaseModel
from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.RefCategoryModel import RefCategory
from app.models.games import (
    ContentWordPhoneme,
    ContentsWord,
    Game,
    GameCompletion,
    GameContent,
    GameProgress,
    Phoneme,
)

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(prefix=f"{API_PREFIX}/analytics", tags=["analytics"])
UNLOCK_COMPLETION_THRESHOLD = 1
SODA_FIELDS = (
    ("substitution", "substitution"),
    ("omission", "omission"),
    ("distortion", "distortion"),
    ("addition", "addition"),
)
SODA_TYPE_MAP = {
    "S": "substitution",
    "O": "omission",
    "D": "distortion",
    "A": "addition",
}
SODA_INSIGHT_TEMPLATES = {
    "substitution": "The child most frequently replaces one sound with another when speaking.",
    "omission": "The child most often leaves out sounds when speaking.",
    "distortion": "The child most often has difficulty producing sounds clearly.",
    "addition": "The child most often adds extra sounds when speaking.",
}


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
    syllable_count: int | None
    audio_url: str | None
    syllable_audio_url: list[str] | None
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


def _number(value: Any) -> float:
    return round(float(value), 2) if value is not None else 0.0


def _normalized_symbol(value: str) -> str:
    return value.strip().strip("/").strip().lower()


def _syllable_count(value: Any) -> int | None:
    if isinstance(value, list):
        return len(value)
    if not isinstance(value, str):
        return None

    try:
        syllables = json.loads(value)
    except json.JSONDecodeError:
        try:
            count = int(value)
        except ValueError:
            return None
        return count if count >= 0 else None

    if isinstance(syllables, list):
        return len(syllables)
    if isinstance(syllables, int) and not isinstance(syllables, bool) and syllables >= 0:
        return syllables
    return None


def _syllable_group_label(value: str) -> str:
    try:
        count = int(value)
    except ValueError:
        return value
    return f"{count} {'syllable' if count == 1 else 'syllables'}"


def _syllable_group_insight_label(value: str) -> str:
    try:
        count = int(value)
    except ValueError:
        return f"{value} words"
    if count == 1:
        return "Single-syllable words"
    return f"{count}-syllable words"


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
        [SODA_INSIGHT_TEMPLATES[error_category]]
        if has_soda_errors
        else ["No sound error patterns were recorded during practice."]
    )
    if weakest_phoneme is not None and weakest_phoneme.accuracy is not None:
        phoneme = f"/{weakest_phoneme.value.strip('/')}/"
        if weakest_phoneme.accuracy == 0:
            observations.append(
                f"The {phoneme} sound needs more practice, as the child has not yet "
                "produced it correctly."
            )
        elif weakest_phoneme.accuracy == 100:
            observations.append(
                f"The {phoneme} sound is being produced consistently, with "
                f"pronunciation accuracy at {weakest_phoneme.accuracy:.1f}%."
            )
        else:
            observations.append(
                f"The {phoneme} sound is still developing, with pronunciation "
                f"accuracy currently at {weakest_phoneme.accuracy:.1f}%."
            )
    if weakest_group is not None and weakest_group.score is not None:
        observations.append(
            f"{_syllable_group_insight_label(weakest_group.syllabus)} could use more "
            f"attention, with pronunciation accuracy currently at "
            f"{weakest_group.score:.1f}%."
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
                    f"Review this target sound in the "
                    f"{_syllable_group_label(weakest_group.syllabus)} group."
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

    return "\n".join(observations), recommendations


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
    summary_query = (
        select(
            func.count(distinct(GameProgress.id)).label("total_games"),
            func.count(
                distinct(GameCompletion.game_progress_id)
            ).label("completed_games"),
            func.count(distinct(Game.ref_category_id)).label("enrolled_programs"),
            select(func.count())
            .select_from(RefCategory)
            .scalar_subquery()
            .label("total_programs"),
        )
        .select_from(Game)
        .outerjoin(GameProgress, GameProgress.game_id == Game.id)
        .outerjoin(
            GameCompletion,
            GameCompletion.game_progress_id == GameProgress.id,
        )
        .where(Game.child_id == child_id)
    )
    summary = db.execute(summary_query).mappings().one()
    completion_count = int(summary["completed_games"] or 0)
    game_count = int(summary["total_games"] or 0)

    soda_query = (
        select(
            func.avg(GameCompletion.ovr_substitution).label("substitution"),
            func.avg(GameCompletion.ovr_omission).label("omission"),
            func.avg(GameCompletion.ovr_distortion).label("distortion"),
            func.avg(GameCompletion.ovr_addition).label("addition"),
        )
        .select_from(Game)
        .join(GameProgress, GameProgress.game_id == Game.id)
        .join(
            GameCompletion,
            GameCompletion.game_progress_id == GameProgress.id,
        )
        .where(Game.child_id == child_id)
    )
    soda_row = db.execute(soda_query).mappings().one()
    soda = {
        name: _number(soda_row[column])
        for name, column in SODA_FIELDS
    }

    details_query = (
        select(
            ContentsWord.id.label("word_id"),
            ContentsWord.word,
            ContentsWord.syllabus,
            ContentsWord.audio_url,
            ContentsWord.syllable_audio_url,
            ContentsWord.pcc_score,
            ContentsWord.soda_errors,
            Phoneme.phoneme_value,
            Phoneme.phoneme_position,
            Phoneme.is_vowel,
            ContentWordPhoneme.phoneme_seq_order,
        )
        .select_from(Game)
        .join(GameProgress, GameProgress.game_id == Game.id)
        .join(
            GameCompletion,
            GameCompletion.game_progress_id == GameProgress.id,
        )
        .join(GameContent, GameContent.game_progress_id == GameProgress.id)
        .join(ContentsWord, ContentsWord.game_content_id == GameContent.id)
        .outerjoin(
            ContentWordPhoneme,
            ContentWordPhoneme.contents_word_id == ContentsWord.id,
        )
        .outerjoin(Phoneme, Phoneme.id == ContentWordPhoneme.phoneme_id)
        .where(Game.child_id == child_id)
        .order_by(
            ContentsWord.syllabus.asc().nulls_last(),
            ContentsWord.word,
            ContentsWord.id,
            ContentWordPhoneme.phoneme_seq_order,
        )
    )
    word_rows = db.execute(details_query).mappings().all()
    grouped_words: dict[int, dict[str, Any]] = {}
    phoneme_totals: dict[str, list[int]] = defaultdict(lambda: [0, 0])

    for row in word_rows:
        word_id = int(row["word_id"])
        if word_id not in grouped_words:
            grouped_words[word_id] = {
                "id": word_id,
                "word": row["word"],
                "syllabus": row["syllabus"] or "Uncategorized",
                "syllable_count": _syllable_count(row["syllabus"]),
                "audio_url": row["audio_url"],
                "syllable_audio_url": row["syllable_audio_url"],
                "stored_pcc_score": row["pcc_score"],
                "correct_consonants": 0,
                "attempted_consonants": 0,
                "phonemes": [],
            }

        if row["phoneme_value"] is None:
            continue

        phoneme_value = str(row["phoneme_value"])
        error_types: list[str] = []
        raw_soda_errors = row["soda_errors"] or []
        for err in raw_soda_errors:
            if not isinstance(err, dict):
                continue
            target = err.get("target") or ""
            if _normalized_symbol(str(target)) != _normalized_symbol(phoneme_value):
                continue

            raw_type = err.get("type", "")
            soda_type = (
                SODA_TYPE_MAP.get(raw_type, raw_type)
                if isinstance(raw_type, str)
                else ""
            )
            if soda_type and soda_type not in error_types:
                error_types.append(soda_type)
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
        syllable_count = word["syllable_count"]
        syllabus = (
            str(syllable_count) if syllable_count is not None else "Uncategorized"
        )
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
                syllabus=word["syllabus"],
                syllable_count=syllable_count,
                audio_url=word["audio_url"],
                syllable_audio_url=word["syllable_audio_url"],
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
        for syllabus, group in sorted(
            groups_by_syllabus.items(),
            key=lambda item: (
                item[0] == "Uncategorized",
                int(item[0]) if item[0] != "Uncategorized" else 0,
            ),
        )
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
