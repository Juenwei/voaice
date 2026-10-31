from pydantic import BaseModel, Field, HttpUrl


class SentenceFormatRequest(BaseModel):
    sentence: str = Field(..., min_length=1, max_length=200)


class SentencePhonemeResponse(BaseModel):
    phoneme_seq_order: int = Field(..., gt=0)
    phoneme_value: str = Field(..., max_length=20)
    phoneme_position: int
    is_vowel: bool


class SentenceWordResponse(BaseModel):
    word: str = Field(..., min_length=1, max_length=30)
    syllabus: list[str] = Field(default_factory=list)
    phonemes: list[SentencePhonemeResponse] = Field(default_factory=list)


class SentenceFormatResponse(BaseModel):
    sentence: str = Field(..., min_length=1, max_length=200)
    img_url: HttpUrl
    video_url: HttpUrl | None = None
    words: list[SentenceWordResponse] = Field(default_factory=list)
