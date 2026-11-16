from pydantic import BaseModel, ConfigDict, Field

from app.schemas.games.GameResponse import GameContentResponse
from app.schemas.games.SodaJsonSchema import SodaErrorEntry


class VTTPhonemeRequest(BaseModel):
    phoneme_seq_order: int = Field(..., gt=0, description="Sequence order of the phoneme within the word")
    phoneme_value: str = Field(..., max_length=20, description="IPA phoneme character or representation")
    phoneme_position: int = Field(default=0, description="Phoneme position tag: 0=vowel, 1=initial, 2=medial, 3=final")
    is_vowel: bool = Field(default=False, description="Whether this phoneme is a vowel")
    phoneme_id: int | None = Field(default=None, description="Optional database phoneme ID if known")

    model_config = ConfigDict(from_attributes=True)


class VTTWordRequest(BaseModel):
    word: str = Field(..., min_length=1, max_length=50, description="Target word text")
    syllabus: str = Field(..., description="Syllable breakdown of the word (e.g., 'ap-ple')")
    phonemes: list[VTTPhonemeRequest] = Field(
        default_factory=list,
        description="Phoneme breakdown sequence of the word",
    )

    model_config = ConfigDict(from_attributes=True)


class VTTContentRequest(BaseModel):
    sentence: str = Field(..., min_length=1, description="Target sentence to evaluate")
    tried_attempts: int = Field(
        default=0,
        ge=0,
        description="Total attempts taken on this level",
    )
    audio_base64: str = Field(
        ...,
        description="Base64-encoded audio string of the child's speech attempt",
    )
    words: list[VTTWordRequest] = Field(
        default_factory=list,
        description="List of target words in the sentence",
    )

    model_config = ConfigDict(from_attributes=True)


class VTTResponse(BaseModel):
    word_accuracy_score: float = Field(..., description="Score get from VTT")
    star_received: int = Field(..., ge=0, le=4, description="Call The Calculate Score Service to calculate the star")
    feedback: str = Field(..., description="Text Feedback from the VTT")
    isPass: bool = Field(..., description="Whether the child passed the practice word attempt")
    modified_content: GameContentResponse | None = Field(
        default=None,
        description="Updated GameContent returned by process_single_game_content_patch when isPass is True, otherwise None",
    )

    model_config = ConfigDict(from_attributes=True)