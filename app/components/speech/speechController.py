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

from app.database import get_db
from app.services.CalculateService import CalculateScoreService
from app.schemas.games.GameResponse import GameContentResponse
from app.schemas.games.SodaJsonSchema import SodaErrorEntry
from app.models.games.GameContentModel import (
    GameContent,
    ContentsWord,
    ContentWordPhoneme,
)
from app.components.speech.speechEngine import get_speech_engine
from app.components.speech.filler_detector import is_filler_only
from app.components.speech.phonemeAnalyzer import assess_sentence
from app.schemas.games.VTTSchema import VTTResponse
from app.schemas.games.GameRequest import GameContentPatchItem, WordEvaluationInput
from app.components.games.GameContentPatchingController import (
    process_single_game_content_patch,
)

API_PREFIX = os.getenv("API_PREFIX", "/api/v1")
router = APIRouter(prefix=f"{API_PREFIX}/games", tags=["Handle Game Voice Evaluation"])
game_evaluation_router = router  # Backward compatibility alias

DbSessionDep = Annotated[Session, Depends(get_db)]


# =========================================================
# SODA CONVERTER
# =========================================================

def convert_analyzer_soda_to_entries(
    soda: dict | None,
    attempt: int,
    recovered: bool = False,
) -> list[SodaErrorEntry]:
    """Convert analyzer SODA dict to a list of SodaErrorEntry models (max 1 per attempt)."""
    soda = soda or {}

    # Priority order: Substitution, Omission, Addition, Distortion
    for err in soda.get("substitution", []):
        return [
            SodaErrorEntry(
                type="S",
                target=err.get("expected"),
                recorded=err.get("actual"),
                attempt=attempt,
                recovered=recovered,
            )
        ]

    for err in soda.get("omission", []):
        return [
            SodaErrorEntry(
                type="O",
                target=err.get("expected"),
                recorded=None,
                attempt=attempt,
                recovered=recovered,
            )
        ]

    for err in soda.get("addition", []):
        return [
            SodaErrorEntry(
                type="A",
                target=None,
                recorded=err.get("actual"),
                attempt=attempt,
                recovered=recovered,
            )
        ]

    for err in soda.get("distortion", []):
        return [
            SodaErrorEntry(
                type="D",
                target=err.get("expected"),
                recorded=err.get("actual"),
                attempt=attempt,
                recovered=recovered,
            )
        ]

    return []


# =========================================================
# SENTENCE PRACTICE FEEDBACK
# =========================================================

def generate_sentence_feedback(
    result: dict,
    needs_practice_words: list[str],
) -> str:
    """Generate child-friendly sentence feedback."""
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
# DATABASE HELPERS
# =========================================================

def get_game_content_with_phonemes(
    db: Session,
    game_content_id: int,
) -> GameContent | None:
    """
    Load one game content together with:
    GameContent -> ContentsWord -> ContentWordPhoneme -> Phoneme.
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
    """
    if not game_content.words:
        raise ValueError(
            "No words are configured for this game content."
        )

    words: list[str] = []
    expected_by_word: list[list[str]] = []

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


# =========================================================
# GAME API VOICE EVALUATION
# =========================================================

@router.post(
    "/content/{game_content_id}/evaluate",
    response_model=VTTResponse,
)
def evaluate_game_content_speech(
    game_content_id: int,
    db: DbSessionDep,
    file: UploadFile = File(...),
    tried_attempts: int = Form(...),
) -> VTTResponse:
    """Evaluate a Read-Aloud WAV recording and return VTTResponse.

    - If evaluation passes (isPass = True), maps the evaluated words into a
      GameContentPatchItem with status='completed' and persists via
      process_single_game_content_patch().
    - If evaluation fails (isPass = False), returns VTTResponse(isPass=False)
      without modifying the database.
    """
    if game_content_id <= 0:
        raise HTTPException(status_code=400, detail="game_content_id must be greater than zero.")
    if tried_attempts < 1 or tried_attempts > 5:
        raise HTTPException(status_code=422, detail="tried_attempts must be between 1 and 5.")

    try:
        content = get_game_content_with_phonemes(db, game_content_id)
        if content is None:
            raise HTTPException(status_code=404, detail="Game content was not found.")

        words, expected_by_word = get_expected_phonemes_from_database(content)
        sentence = (content.sentence or "").strip()
        if not sentence:
            raise HTTPException(status_code=422, detail="The game content does not have a sentence.")

        audio_bytes = file.file.read()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Uploaded audio is empty.")

        engine = get_speech_engine()
        audio_array = engine.decode_wav(audio_bytes, max_seconds=30.0)
        actual_phonemes = engine.detect_phonemes(audio_array)
        if not actual_phonemes:
            raise HTTPException(status_code=422, detail="No phonemes could be detected from the recording.")

        # Ignore a recording only when the whole phoneme sequence is a recognised filler pattern.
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

        result = assess_sentence(words, expected_by_word, actual_phonemes)
        sentence_score = result.get("score")
        if sentence_score is None:
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Marking system is not working: score is null.",
            )

        word_results = result.get("word_results", [])
        if len(word_results) != len(content.words):
            raise ValueError("The number of analyzed words does not match the number of database word records.")

        needs_practice_words = [
            item["word"]
            for item in word_results
            if item.get("score") is None or item["score"] < 75
        ]
        feedback = generate_sentence_feedback(result, needs_practice_words)

        earned_stars = CalculateScoreService.calculate_stars(
            word_accuracy=sentence_score,
            tries_attempt=tried_attempts,
        )
        is_pass = CalculateScoreService.is_pass(sentence_score)

        if not is_pass:
            return VTTResponse(
                word_accuracy_score=float(sentence_score),
                star_received=earned_stars,
                feedback=feedback,
                isPass=False,
                modified_content=None,
            )

        ordered_word_records = sorted(content.words, key=lambda row: row.id)
        word_inputs: list[WordEvaluationInput] = []

        for word_record, word_result in zip(ordered_word_records, word_results):
            if (word_result.get("word") or "").strip().lower() != (word_record.word or "").strip().lower():
                raise ValueError("Analyzed word order does not match the database word order.")

            word_soda = word_result.get("soda") or {}
            soda_entries = convert_analyzer_soda_to_entries(
                word_soda,
                attempt=tried_attempts,
                recovered=True,
            )

            consonant_count = sum(
                1
                for link in word_record.phoneme_links
                if link.phoneme is not None and not link.phoneme.is_vowel
            )
            total_consonants = (
                consonant_count if consonant_count > 0 else len(word_record.phoneme_links)
            )

            if word_result.get("score") is None and not word_result.get("actual_phonemes"):
                word_pcc_score = CalculateScoreService.calculate_normal_pcc(
                    0,
                    total_consonants=total_consonants,
                )
            else:
                word_error_types = (
                    ["S"] * len(word_soda.get("substitution", []))
                    + ["O"] * len(word_soda.get("omission", []))
                    + ["A"] * len(word_soda.get("addition", []))
                    + ["D"] * len(word_soda.get("distortion", []))
                )
                word_pcc_score = CalculateScoreService.calculate_normal_pcc(
                    word_error_types,
                    total_consonants=total_consonants,
                )

            word_inputs.append(
                WordEvaluationInput(
                    word=word_record.word,
                    soda_errors=soda_entries if soda_entries else None,
                    pcc_score=word_pcc_score,
                )
            )

        patch_item = GameContentPatchItem(
            tried_attempts=tried_attempts,
            status="completed",
            words=word_inputs,
        )

        updated_content = process_single_game_content_patch(
            db=db,
            game_content_id=game_content_id,
            item=patch_item,
        )
        db.commit()
        db.refresh(updated_content)

        return VTTResponse(
            word_accuracy_score=float(sentence_score),
            star_received=earned_stars,
            feedback=feedback,
            isPass=True,
            modified_content=GameContentResponse.model_validate(updated_content),
        )

    except HTTPException:
        db.rollback()
        raise
    except ValueError as exc:
        db.rollback()
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        print(f"Game content voice evaluation/database error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="An error occurred during game content voice evaluation.",
        ) from exc
