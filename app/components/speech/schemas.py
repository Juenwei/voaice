
from typing import Optional
from pydantic import BaseModel, Field


# =========================================================
# PHONEME OPERATION
# =========================================================

class PhonemeOperation(BaseModel):
    type: str
    expected: Optional[str] = None
    actual: Optional[str] = None
    expected_index: Optional[int] = None
    actual_index: Optional[int] = None


# =========================================================
# SODA ERROR
# =========================================================

class SODAError(BaseModel):
    expected: Optional[str] = None
    actual: Optional[str] = None


class SODAResult(BaseModel):
    substitution: list[SODAError] = Field(default_factory=list)
    omission: list[SODAError] = Field(default_factory=list)
    addition: list[SODAError] = Field(default_factory=list)
    distortion: list[SODAError] = Field(default_factory=list)


# =========================================================
# WORD PRACTICE RESPONSE (FLASHCARD / TAP & SPEAK)
# =========================================================

class WordPracticeResponse(BaseModel):
    word: str
    expected_phonemes: list[str] = Field(default_factory=list)
    actual_phonemes: list[str] = Field(default_factory=list)
    score: Optional[float] = None

    # Number of stars received
    star_received: int = 0

    status: str
    operations: list[PhonemeOperation] = Field(default_factory=list)
    soda: SODAResult
    feedback: str


# =========================================================
# SENTENCE WORD RESULT (READ-ALOUD)
# =========================================================

class SentenceWordResult(BaseModel):
    word: str
    expected_phonemes: list[str] = Field(default_factory=list)
    actual_phonemes: list[str] = Field(default_factory=list)
    score: Optional[float] = None
    status: str
    soda: SODAResult = Field(default_factory=SODAResult)


# =========================================================
# SENTENCE PRACTICE RESPONSE (READ-ALOUD STUDIO)
# =========================================================

class SentencePracticeResponse(BaseModel):
    sentence: str
    expected_phonemes: list[str] = Field(default_factory=list)
    actual_phonemes: list[str] = Field(default_factory=list)
    score: Optional[float] = None

    # Number of stars received
    star_received: int = 0

    status: str
    word_results: list[SentenceWordResult] = Field(default_factory=list)

    # Words that need additional practice
    needs_practice_words: list[str] = Field(default_factory=list)

    soda: SODAResult = Field(default_factory=SODAResult)

    feedback: str


# =========================================================
# SPEECH HEALTH RESPONSE
# =========================================================

class SpeechHealthResponse(BaseModel):
    status: str
    model: str
    device: str
