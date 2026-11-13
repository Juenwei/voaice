import re
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    UploadFile,
    File,
    Form,
    HTTPException,
)
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload, joinedload

from app.database import get_db
from app.services.CalculateService import CalculateScoreService
from app.models.games.GameContentModel import (
    GameContent,
    ContentsWord,
    ContentWordPhoneme,
)
from app.components.speech.speechEngine import get_speech_engine
from app.components.speech.pronunciation import make_expected_pronunciations
from app.components.speech.phonemeAnalyzer import (
    assess_best_pronunciation,
    assess_sentence,
)
from app.components.speech.schemas import (
    WordPracticeResponse,
    SentencePracticeResponse,
    SpeechHealthResponse,
)


router = APIRouter()

# Reuse the same SQLAlchemy session dependency as Game Backend.
DbSessionDep = Annotated[Session, Depends(get_db)]


# =========================================================
# WORD PRACTICE FEEDBACK
# =========================================================

def generate_feedback(word: str, result: dict) -> str:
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
        return (
            f"Great effort! The sounds in {word} "
            "matched the practice word."
        )

    if not errors and close_sounds:
        return (
            f"Well done! You said {word}. "
            "That vowel sound was close. Let's keep practising!"
        )

    first = errors[0]

    if first["type"] == "SUBSTITUTION":
        return (
            f"Good try! Let's practise the /{first['expected']}/ "
            f"sound in {word} together."
        )

    if first["type"] == "OMISSION":
        return (
            f"Good try! Let's practise adding the /{first['expected']}/ "
            f"sound in {word}."
        )

    if first["type"] == "ADDITION":
        return (
            f"Good try! Let's practise saying {word} without "
            f"the extra /{first['actual']}/ sound."
        )

    return f"Good try! Let's practise saying {word} together."


# =========================================================
# SENTENCE PRACTICE FEEDBACK
# =========================================================

def generate_sentence_feedback(
    result: dict,
    needs_practice_words: list[str],
) -> str:
    score = result.get("score")

    if score is None:
        return (
            "I couldn't assess the sentence clearly. "
            "Please try recording again."
        )

    if score >= 85.0:
        if needs_practice_words:
            words = ", ".join(needs_practice_words)
            return (
                "Wonderful reading! You reached the target score. "
                f"Let's practise these words again later: {words}!"
            )

        return (
            "Wonderful reading! You reached 85% or higher. "
            "Keep up the great work!"
        )

    if needs_practice_words:
        words = ", ".join(needs_practice_words)
        return (
            f"Good effort! These words may need more practice: {words}. "
            "Keep practising!"
        )

    return (
        "Good effort! Keep practising the sentence. "
        "You are doing your best!"
    )


# =========================================================
# DATABASE HELPER: LOAD GAME CONTENT AND EXPECTED PHONEMES
# =========================================================

def get_game_content_with_phonemes(
    db: Session,
    game_content_id: int,
) -> GameContent | None:
    """
    Load one game content together with:
    GameContent -> ContentsWord -> ContentWordPhoneme -> Phoneme.

    ContentsWord.phoneme_links is already ordered by
    phoneme_seq_order in GameContentModel.py.
    """
    statement = (
        select(GameContent)
        .where(GameContent.id == game_content_id)
        .options(
            selectinload(GameContent.words)
            .selectinload(ContentsWord.phoneme_links)
            .joinedload(ContentWordPhoneme.phoneme)
        )
    )

    return db.scalar(statement)


def get_expected_phonemes_from_database(
    game_content: GameContent,
) -> tuple[list[str], list[list[str]]]:
    """
    Return the database words and their expected phoneme sequences.

    The phoneme order comes from ContentWordPhoneme.phoneme_seq_order.
    """
    if not game_content.words:
        raise ValueError(
            "No words are configured for this game content."
        )

    words: list[str] = []
    expected_by_word: list[list[str]] = []

    # ContentsWord currently has no explicit sequence column.
    # Use its primary-key order as the stored creation order.
    ordered_word_records = sorted(
        game_content.words,
        key=lambda record: record.id,
    )

    for word_record in ordered_word_records:
        word = (word_record.word or "").strip().lower()

        if not word:
            raise ValueError(
                f"Game content word record {word_record.id} is empty."
            )

        # Relationship is configured with order_by=phoneme_seq_order.
        phoneme_links = sorted(
            word_record.phoneme_links,
            key=lambda link: link.phoneme_seq_order,
        )

        expected_phonemes = [
            link.phoneme.phoneme_value
            for link in phoneme_links
            if link.phoneme is not None
            and link.phoneme.phoneme_value
        ]

        if not expected_phonemes:
            raise ValueError(
                f"No expected phonemes are configured for '{word}'."
            )

        words.append(word)
        expected_by_word.append(expected_phonemes)

    return words, expected_by_word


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
    """
    Calculate the SODA summary for one game session.

    Only words with a saved pcc_score are included. This prevents words
    that the child has not practised yet from affecting the percentages.

    Each category count represents the number of assessed words that contain
    at least one error in that category (not the total phoneme-error events).
    The function only calculates values; it does not save anything to the DB.
    """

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
            # Ignore words that do not have an assessment score yet.
            if word.pcc_score is None:
                continue

            assessed_words += 1

            # Count a word once per category, even if it has multiple
            # phoneme errors in that category.
            if word.substitution:
                sub_count += 1
            if word.omission:
                omi_count += 1
            if word.distortion:
                dis_count += 1
            if word.addition:
                add_count += 1

    def percentage(count: int) -> float:
        if assessed_words == 0:
            return 0.0
        return round((count / assessed_words) * 100, 2)

    return {
        # Keep total_words as a compatibility-friendly key, but it now
        # means the number of words that have actually been assessed.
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
# WORD PRACTICE API
# Existing standalone word practice endpoint is preserved.
# =========================================================

@router.post(
    "/practice/word",
    response_model=WordPracticeResponse,
)
def practice_word(
    db: DbSessionDep,
    contents_word_id: int = Form(...),
    audio: UploadFile = File(...),
):
    """
    Assess one Flashcard / Tap & Speak word using expected phonemes
    stored in ContentsWord -> ContentWordPhoneme -> Phoneme.

    Saves the latest word score and SODA results to ContentsWord.
    """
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

        result = assess_best_pronunciation(
            [expected_phonemes],
            actual_phonemes,
        )
        feedback = generate_feedback(word, result)

        word_score = result.get("score")

        # Flashcard has no per-word attempt counter in the existing database.
        # Therefore, each assessment is treated as a fresh attempt.
        star_received = 0
        if word_score is not None:
            star_received = CalculateScoreService.calculate_stars(
                word_accuracy=word_score,
                tries_attempt=1,
            )

        if word_score is not None:
            # ContentsWord.pcc_score is an Integer column.
            word_record.pcc_score = round(word_score)

        word_soda = result.get("soda") or {}
        word_record.substitution = word_soda.get("substitution", [])
        word_record.omission = word_soda.get("omission", [])
        word_record.addition = word_soda.get("addition", [])
        word_record.distortion = word_soda.get("distortion", [])

        db.commit()

        return WordPracticeResponse(
            word=word,
            expected_phonemes=result.get(
                "expected_phonemes",
                expected_phonemes,
            ),
            actual_phonemes=result.get(
                "actual_phonemes",
                actual_phonemes,
            ),
            score=word_score,
            star_received=star_received,
            status=result.get("status", "UNABLE_TO_ASSESS"),
            operations=result.get("operations", []),
            soda=word_soda,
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
        print(f"Word assessment/database error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during word assessment.",
        ) from exc


# =========================================================
# SENTENCE PRACTICE API - DATABASE INTEGRATION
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
    """
    Assess a sentence using expected phonemes stored in the database.

    Form data:
        game_content_id: ID from game_contents table
        audio: WAV audio recording

    This endpoint:
        1. Loads the sentence, words and expected phonemes from DB.
        2. Detects the child's actual phonemes using Wav2Vec2.
        3. Runs the existing sentence/SODA analyzer.
        4. Saves sentence score, word scores and SODA results.
        5. Increments tried_attempts.
    """

    if game_content_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="game_content_id must be greater than zero.",
        )

    try:
        # 1. Retrieve game content and its expected phonemes.
        game_content = get_game_content_with_phonemes(
            db,
            game_content_id,
        )

        if game_content is None:
            raise HTTPException(
                status_code=404,
                detail="Game content was not found.",
            )

        # 2. Get expected words and phonemes from the database.
        words, expected_by_word = get_expected_phonemes_from_database(
            game_content,
        )

        sentence = (game_content.sentence or "").strip()

        if not sentence:
            raise HTTPException(
                status_code=422,
                detail="The game content does not have a sentence.",
            )

        # 3. Read audio.
        audio_bytes = audio.file.read()

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio is empty.",
            )

        # 4. Load speech engine and decode WAV.
        engine = get_speech_engine()

        audio_array = engine.decode_wav(
            audio_bytes,
            max_seconds=30.0,
        )

        # 5. Detect actual phonemes.
        actual_phonemes = engine.detect_phonemes(audio_array)

        if not actual_phonemes:
            raise HTTPException(
                status_code=422,
                detail="No phonemes could be detected from the recording.",
            )

        # 6. Run existing phoneme analyzer using DB expected phonemes.
        result = assess_sentence(
            words,
            expected_by_word,
            actual_phonemes,
        )

        score = result.get("score")

        # 7. Identify words that need additional practice.
        needs_practice_words = [
            item["word"]
            for item in result.get("word_results", [])
            if item.get("score") is not None
            and item["score"] < 75
        ]

        # 8. Generate child-friendly feedback.
        feedback = generate_sentence_feedback(
            result,
            needs_practice_words,
        )

        # 9. Update database only after assessment has completed.
        # Count each submitted recording as an attempt, including recordings
        # that could not be assessed reliably.
        game_content.tried_attempts = (
            (game_content.tried_attempts or 0) + 1
        )

        # Calculate Read-Aloud stars using the updated attempt count.
        star_received = 0
        if score is not None:
            star_received = CalculateScoreService.calculate_stars(
                word_accuracy=score,
                tries_attempt=game_content.tried_attempts,
            )

        if score is not None:
            game_content.sentence_pcc_score = score

        # Match each analyzer result to its database word by order.
        # assess_sentence() receives the DB words in this same order.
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
            # Save the score if the analyzer could assess this word.
            word_score = word_result.get("score")

            if word_score is not None:
                # Existing DB column is Integer, while analyzer returns float.
                word_record.pcc_score = round(word_score)

            word_soda = word_result.get("soda") or {}

            # These are JSONB columns in ContentsWord.
            word_record.substitution = word_soda.get(
                "substitution",
                [],
            )
            word_record.omission = word_soda.get(
                "omission",
                [],
            )
            word_record.addition = word_soda.get(
                "addition",
                [],
            )
            word_record.distortion = word_soda.get(
                "distortion",
                [],
            )

        # 10. Save all changes together.
        db.commit()

        # 11. Return the speech assessment response.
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
