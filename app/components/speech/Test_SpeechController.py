import os
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException,
    status,
)
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload, joinedload
from sqlalchemy.orm.attributes import flag_modified

from app.database import get_db
from app.services.CalculateService import CalculateScoreService
from app.schemas.games.SodaJsonSchema import SodaErrorEntry
from app.models.games.GameContentModel import (
    GameContent,
    ContentsWord,
    ContentWordPhoneme,
)
from app.components.speech.speechEngine import get_speech_engine
from app.components.speech.filler_detector import is_filler_only
from app.components.speech.phonemeAnalyzer import (
    assess_best_pronunciation,
    assess_sentence,
)
from app.components.speech.schemas import (
    WordPracticeResponse,
    SentencePracticeResponse,
    SpeechHealthResponse,
)
from app.schemas.games.VTTSchema import VTTResponse
from app.components.speech.speechController import (
    get_game_content_with_phonemes,
    get_expected_phonemes_from_database,
    generate_sentence_feedback,
    convert_analyzer_soda_to_entries,
)

router = APIRouter()
DbSessionDep = Annotated[Session, Depends(get_db)]


# =========================================================
# SODA FORMAT ADAPTER (LEGACY / TESTING)
# =========================================================

def to_soda_detail(errors: list[dict] | None) -> dict:
    """Convert analyzer SODA list into SodaErrorDetail shape."""
    first_error = (errors or [None])[0]
    if first_error is None:
        return {"exists": False, "target": None, "recorded": None}

    return {
        "exists": True,
        "target": first_error.get("expected"),
        "recorded": first_error.get("actual"),
    }


def to_soda_fields(soda: dict | None) -> dict:
    """Return all four category fields."""
    soda = soda or {}
    return {
        "substitution": to_soda_detail(soda.get("substitution")),
        "addition": to_soda_detail(soda.get("addition")),
        "distortion": to_soda_detail(soda.get("distortion")),
        "omission": to_soda_detail(soda.get("omission")),
    }


def save_word_soda_and_score(
    word_record: ContentsWord,
    score: float | None,
    soda: dict | None,
    attempt: int = 1,
    recovered: bool = False,
) -> None:
    """Save pcc_score and append incoming SODA error to ContentsWord.soda_errors JSONB."""
    if score is not None:
        word_record.pcc_score = round(score, 2)

    incoming_errors = convert_analyzer_soda_to_entries(
        soda, attempt=attempt, recovered=recovered
    )

    existing: list[dict] = [
        dict(e) for e in (word_record.soda_errors or []) if isinstance(e, dict)
    ]
    existing_attempts = {e.get("attempt") for e in existing}

    for err in incoming_errors:
        if len(existing) >= 3:
            break
        if err.attempt not in existing_attempts:
            entry_dict = err.model_dump()
            existing.append(entry_dict)
            existing_attempts.add(err.attempt)

    word_record.soda_errors = existing if existing else None
    flag_modified(word_record, "soda_errors")


# =========================================================
# FEEDBACK GENERATOR
# =========================================================

def generate_feedback(word: str, result: dict) -> str:
    """Child-friendly feedback for single word practice."""
    if result.get("score") is None:
        return "I couldn't hear that clearly. Let's try again."

    operations = result.get("operations", [])
    errors = [
        op for op in operations
        if op["type"] not in ("MATCH", "CLOSE_MATCH")
    ]
    close_sounds = [
        op for op in operations
        if op["type"] == "CLOSE_MATCH"
    ]

    if not errors and not close_sounds:
        return f"Great effort! The sounds in {word} matched the practice word."

    if not errors and close_sounds:
        return f"Well done! You said {word}. That vowel sound was close. Let's keep practising!"

    first = errors[0]
    if first["type"] == "SUBSTITUTION":
        return f"Good try! Let's practise the /{first['expected']}/ sound in {word} together."
    if first["type"] == "OMISSION":
        return f"Good try! Let's practise adding the /{first['expected']}/ sound in {word}."
    if first["type"] == "ADDITION":
        return f"Good try! Let's practise saying {word} without the extra /{first['actual']}/ sound."

    return f"Good try! Let's practise saying {word} together."


# =========================================================
# DATABASE HELPERS FOR WORD PRACTICE
# =========================================================

def get_contents_word_with_phonemes(
    db: Session,
    contents_word_id: int,
) -> ContentsWord | None:
    """Load one flashcard word and its expected phonemes from the database."""
    statement = (
        select(ContentsWord)
        .where(ContentsWord.id == contents_word_id)
        .options(
            selectinload(ContentsWord.phoneme_links)
            .joinedload(ContentWordPhoneme.phoneme)
        )
    )
    return db.scalar(statement)


def get_expected_word_phonemes(word_record: ContentsWord) -> list[str]:
    """Return a word's expected phonemes in sequence order."""
    phoneme_links = sorted(
        word_record.phoneme_links,
        key=lambda link: link.phoneme_seq_order,
    )
    return [
        link.phoneme.phoneme_value
        for link in phoneme_links
        if link.phoneme is not None and link.phoneme.phoneme_value
    ]


def calculate_game_soda_summary(contents: list[GameContent]) -> dict:
    """Calculate the SODA summary for one game session."""
    assessed_words = 0
    sub_count = 0
    omi_count = 0
    dis_count = 0
    add_count = 0

    total_sentence_score = 0.0
    scored_sentences = 0

    for content in contents:
        if content.sentence_pcc_score is not None:
            total_sentence_score += float(content.sentence_pcc_score)
            scored_sentences += 1

        for word in content.words or []:
            if word.pcc_score is None:
                continue

            assessed_words += 1
            soda_errs = getattr(word, "soda_errors", None) or []
            if isinstance(soda_errs, list):
                if any(e.get("type") == "S" for e in soda_errs if isinstance(e, dict)):
                    sub_count += 1
                if any(e.get("type") == "O" for e in soda_errs if isinstance(e, dict)):
                    omi_count += 1
                if any(e.get("type") == "D" for e in soda_errs if isinstance(e, dict)):
                    dis_count += 1
                if any(e.get("type") == "A" for e in soda_errs if isinstance(e, dict)):
                    add_count += 1

    def percentage(count: int) -> float:
        if assessed_words == 0:
            return 0.0
        return round((count / assessed_words) * 100, 2)

    return {
        "total_words": assessed_words,
        "assessed_words": assessed_words,
        "sub_count": sub_count,
        "omi_count": omi_count,
        "dis_count": dis_count,
        "add_count": add_count,
        "avg_substitution": percentage(sub_count),
        "avg_omission": percentage(omi_count),
        "avg_distortion": percentage(dis_count),
        "avg_addition": percentage(add_count),
        "avg_sentence_pcc": (
            round(total_sentence_score / scored_sentences, 2)
            if scored_sentences > 0 else 0.0
        ),
        "scored_sentences": scored_sentences,
    }


# =========================================================
# HEALTH CHECK
# =========================================================

@router.get(
    "/health",
    response_model=SpeechHealthResponse,
)
def speech_health():
    engine_loaded = get_speech_engine.cache_info().currsize > 0

    if engine_loaded:
        return SpeechHealthResponse(
            status="ready",
            model="facebook/wav2vec2-lv-60-espeak-cv-ft",
            device="loaded",
        )

    return SpeechHealthResponse(
        status="not_loaded",
        model="facebook/wav2vec2-lv-60-espeak-cv-ft",
        device="not_initialized",
    )


# =========================================================
# WORD PRACTICE API (TESTING)
# =========================================================

@router.post(
    "/practice/word",
    response_model=VTTResponse,
)
def practice_word(
    db: DbSessionDep,
    contents_word_id: int = Form(...),
    audio: UploadFile = File(...),
):
    """Assess one Flashcard / Tap & Speak word."""
    if contents_word_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="contents_word_id must be greater than zero.",
        )

    try:
        word_record = get_contents_word_with_phonemes(
            db,
            contents_word_id,
        )

        if word_record is None:
            raise HTTPException(
                status_code=404,
                detail="Flashcard word was not found.",
            )

        word = (word_record.word or "").strip().lower()
        if not word:
            raise HTTPException(
                status_code=422,
                detail="The database word is empty.",
            )

        expected_phonemes = get_expected_word_phonemes(word_record)
        if not expected_phonemes:
            raise HTTPException(
                status_code=422,
                detail=f"No expected phonemes are configured for '{word}'.",
            )

        audio_bytes = audio.file.read()
        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio is empty.",
            )

        engine = get_speech_engine()
        audio_array = engine.decode_wav(
            audio_bytes,
            max_seconds=8.0,
        )
        actual_phonemes = engine.detect_phonemes(audio_array)

        if not actual_phonemes:
            raise HTTPException(
                status_code=422,
                detail="No phonemes could be detected from the recording.",
            )

        if is_filler_only(actual_phonemes, expected_phonemes):
            raise HTTPException(
                status_code=422,
                detail=(
                    "Only a hesitation sound was detected "
                    "(for example, 'umm' or 'erm'). Please try saying the word again."
                ),
            )

        result = assess_best_pronunciation(
            [expected_phonemes],
            actual_phonemes,
        )
        feedback = generate_feedback(word, result)

        word_score = result.get("score")
        if word_score is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Marking system is not working: score is null.",
            )

        star_received = CalculateScoreService.calculate_stars(
            word_accuracy=word_score,
            tries_attempt=1,
        )

        word_soda = result.get("soda") or {}
        save_word_soda_and_score(
            word_record=word_record,
            score=word_score,
            soda=word_soda,
            attempt=1,
            recovered=False,
        )

        db.commit()

        is_pass = CalculateScoreService.is_pass(word_score)

        return VTTResponse(
            word_accuracy_score=float(word_score),
            star_received=star_received,
            feedback=feedback,
            isPass=is_pass,
            modified_content=None,
        )

    except HTTPException:
        db.rollback()
        raise

    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        db.rollback()
        print(f"Word assessment/database error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during word assessment.",
        ) from exc


# =========================================================
# SENTENCE PRACTICE API (TESTING)
# =========================================================

@router.post(
    "/practice/sentence",
    response_model=SentencePracticeResponse,
)
def practice_sentence(
    db: DbSessionDep,
    game_content_id: int = Form(...),
    audio: UploadFile = File(...),
):
    """Assess a sentence using expected phonemes stored in the database."""
    if game_content_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="game_content_id must be greater than zero.",
        )

    try:
        game_content = get_game_content_with_phonemes(
            db,
            game_content_id,
        )

        if game_content is None:
            raise HTTPException(
                status_code=404,
                detail="Game content was not found.",
            )

        words, expected_by_word = get_expected_phonemes_from_database(
            game_content,
        )

        sentence = (game_content.sentence or "").strip()
        if not sentence:
            raise HTTPException(
                status_code=422,
                detail="The game content does not have a sentence.",
            )

        audio_bytes = audio.file.read()
        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio is empty.",
            )

        engine = get_speech_engine()
        audio_array = engine.decode_wav(
            audio_bytes,
            max_seconds=30.0,
        )
        actual_phonemes = engine.detect_phonemes(audio_array)

        if not actual_phonemes:
            raise HTTPException(
                status_code=422,
                detail="No phonemes could be detected from the recording.",
            )

        expected_sentence_phonemes = [
            phone
            for word_phones in expected_by_word
            for phone in word_phones
        ]
        if is_filler_only(actual_phonemes, expected_sentence_phonemes):
            raise HTTPException(
                status_code=422,
                detail=(
                    "Only a hesitation sound was detected "
                    "(for example, 'umm' or 'erm'). Please try reading again."
                ),
            )

        result = assess_sentence(
            words,
            expected_by_word,
            actual_phonemes,
        )
        score = result.get("score")

        needs_practice_words = [
            item["word"]
            for item in result.get("word_results", [])
            if item.get("score") is not None and item["score"] < 75
        ]
        feedback = generate_sentence_feedback(
            result,
            needs_practice_words,
        )

        game_content.tried_attempts = (game_content.tried_attempts or 0) + 1
        star_received = 0
        if score is not None:
            star_received = CalculateScoreService.calculate_stars(
                word_accuracy=score,
                tries_attempt=game_content.tried_attempts,
            )
            game_content.sentence_pcc_score = score

        word_results = result.get("word_results", [])
        if len(word_results) != len(game_content.words):
            raise ValueError(
                "The number of analyzed words does not match "
                "the number of database word records."
            )

        ordered_word_records = sorted(
            game_content.words,
            key=lambda record: record.id,
        )

        for word_record, word_result in zip(
            ordered_word_records,
            word_results,
        ):
            word_score = word_result.get("score")
            word_soda = word_result.get("soda") or {}
            save_word_soda_and_score(
                word_record=word_record,
                score=word_score,
                soda=word_soda,
                attempt=game_content.tried_attempts or 1,
                recovered=False,
            )

        db.commit()

        return SentencePracticeResponse(
            sentence=sentence,
            expected_phonemes=result.get(
                "expected_phonemes",
                [],
            ),
            actual_phonemes=result.get(
                "actual_phonemes",
                actual_phonemes,
            ),
            score=score,
            star_received=star_received,
            status=result.get(
                "status",
                "UNABLE_TO_ASSESS",
            ),
            word_results=word_results,
            needs_practice_words=needs_practice_words,
            soda=result.get("soda", {}),
            feedback=feedback,
        )

    except HTTPException:
        db.rollback()
        raise

    except ValueError as exc:
        db.rollback()
        raise HTTPException(
            status_code=422,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        db.rollback()
        print(f"Sentence assessment/database error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during sentence assessment.",
        ) from exc
