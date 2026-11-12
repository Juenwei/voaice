
import re

from fastapi import (
    APIRouter,
    UploadFile,
    File,
    Form,
    HTTPException,
    Depends,
)

from sqlalchemy.orm import Session

from app.database import get_db

from app.components.speech.speechEngine import get_speech_engine

from app.components.speech.pronunciation import (
    make_expected_pronunciations,
)

from app.components.speech.phoneme_repository import (
    get_database_pronunciation,
)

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
# SENTENCE PRONUNCIATION HELPER
# =========================================================

def get_sentence_pronunciations(sentence: str, tokenizer):

    words = re.findall(r"[a-zA-Z']+", sentence.lower())

    if not words:
        raise ValueError("No valid words found in the sentence.")

    expected_by_word = []

    for word in words:

        candidates = make_expected_pronunciations(
            word,
            tokenizer
        )

        if not candidates:
            raise ValueError(
                f"No supported pronunciation found for '{word}'."
            )

        # Select the first available pronunciation for now.
        expected_by_word.append(candidates[0])

    return words, expected_by_word


# =========================================================
# SENTENCE PRACTICE FEEDBACK
# =========================================================

def generate_sentence_feedback(
    result: dict,
    needs_practice_words: list[str]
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
# HEALTH CHECK
# =========================================================

@router.get(
    "/health",
    response_model=SpeechHealthResponse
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
# =========================================================

@router.post(
    "/practice/word",
    response_model=WordPracticeResponse
)
def practice_word(
    word: str = Form(...),
    contents_word_id: int = Form(...),
    audio: UploadFile = File(...),
    db: Session = Depends(get_db),
):

    word = word.strip().lower()

    if not word:
        raise HTTPException(
            status_code=400,
            detail="Target word cannot be empty."
        )

    if len(word) > 50:
        raise HTTPException(
            status_code=400,
            detail="Target word is too long."
        )

    if contents_word_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid contents_word_id."
        )

    try:

        # 1. Read uploaded audio
        audio_bytes = audio.file.read()

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio is empty."
            )

        # 2. Load speech model
        engine = get_speech_engine()

        # 3. Decode WAV audio
        audio_array = engine.decode_wav(
            audio_bytes,
            max_seconds=8.0
        )

        # 4. Detect actual phonemes from child's audio
        actual_phonemes = engine.detect_phonemes(audio_array)

        if not actual_phonemes:
            raise HTTPException(
                status_code=422,
                detail="No phonemes could be detected from the recording."
            )

        # =================================================
        # 5. GET EXPECTED PRONUNCIATION
        # =================================================

        db_result = get_database_pronunciation(
            db=db,
            contents_word_id=contents_word_id,
            submitted_word=word
        )

        if db_result is not None:

            # Use phonemes from database
            expected_candidates = [
                db_result["expected_phonemes"]
            ]

            pronunciation_source = "database"

        else:

            # Fallback to CMUdict
            expected_candidates = make_expected_pronunciations(
                word,
                engine.tokenizer
            )

            pronunciation_source = "CMUdict"

        if not expected_candidates:
            raise HTTPException(
                status_code=422,
                detail=f"No supported pronunciation found for '{word}'."
            )

        print(
            f"Pronunciation source for '{word}': "
            f"{pronunciation_source}"
        )

        # =================================================
        # 6. COMPARE EXPECTED AND ACTUAL PHONEMES
        # =================================================

        result = assess_best_pronunciation(
            expected_candidates,
            actual_phonemes
        )

        # 7. Generate feedback
        feedback = generate_feedback(
            word,
            result
        )

        # 8. Return JSON response
        return WordPracticeResponse(
            word=word,

            expected_phonemes=result.get(
                "expected_phonemes", []
            ),

            actual_phonemes=result.get(
                "actual_phonemes",
                actual_phonemes
            ),

            score=result.get("score"),

            status=result.get(
                "status",
                "UNABLE_TO_ASSESS"
            ),

            operations=result.get(
                "operations", []
            ),

            soda=result.get(
                "soda", {}
            ),

            feedback=feedback,
        )

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        ) from exc

    except Exception as exc:
        print(f"Speech assessment error: {exc}")

        raise HTTPException(
            status_code=500,
            detail="An error occurred during speech assessment."
        ) from exc


# =========================================================
# SENTENCE PRACTICE API
# =========================================================

@router.post(
    "/practice/sentence",
    response_model=SentencePracticeResponse
)
def practice_sentence(
    sentence: str = Form(...),
    audio: UploadFile = File(...),
):

    sentence = sentence.strip()

    if not sentence:
        raise HTTPException(
            status_code=400,
            detail="Sentence cannot be empty."
        )

    if len(sentence) > 500:
        raise HTTPException(
            status_code=400,
            detail="Sentence is too long."
        )

    try:

        # 1. Read uploaded audio
        audio_bytes = audio.file.read()

        if not audio_bytes:
            raise HTTPException(
                status_code=400,
                detail="Uploaded audio is empty."
            )

        # 2. Load speech engine
        engine = get_speech_engine()

        # 3. Decode WAV audio
        audio_array = engine.decode_wav(
            audio_bytes,
            max_seconds=30.0
        )

        # 4. Detect actual phonemes
        actual_phonemes = engine.detect_phonemes(audio_array)

        if not actual_phonemes:
            raise HTTPException(
                status_code=422,
                detail="No phonemes could be detected from the recording."
            )

        # 5. Get expected pronunciation for every word
        words, expected_by_word = get_sentence_pronunciations(
            sentence,
            engine.tokenizer
        )

        # 6. Analyse the whole sentence
        result = assess_sentence(
            words,
            expected_by_word,
            actual_phonemes
        )

        # 7. Get overall sentence score
        score = result.get("score")

        # 8. Identify words that need additional practice
        needs_practice_words = [
            item["word"]
            for item in result.get("word_results", [])
            if item.get("score") is not None
            and item["score"] < 75
        ]

        # 9. Generate assessment feedback
        feedback = generate_sentence_feedback(
            result,
            needs_practice_words
        )

        # 10. Return speech assessment results
        return SentencePracticeResponse(
            sentence=sentence,

            expected_phonemes=result.get(
                "expected_phonemes", []
            ),

            actual_phonemes=result.get(
                "actual_phonemes",
                actual_phonemes
            ),

            score=score,

            status=result.get(
                "status",
                "UNABLE_TO_ASSESS"
            ),

            word_results=result.get(
                "word_results", []
            ),

            needs_practice_words=needs_practice_words,

            soda=result.get(
                "soda", {}
            ),

            feedback=feedback,
        )

    except HTTPException:
        raise

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        ) from exc

    except Exception as exc:
        print(f"Sentence assessment error: {exc}")

        raise HTTPException(
            status_code=500,
            detail="An error occurred during speech assessment."
        ) from exc
