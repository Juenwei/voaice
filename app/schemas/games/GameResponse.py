import json
from typing import Any

from pydantic import BaseModel, Field, ConfigDict, computed_field, AliasChoices, field_validator
from datetime import datetime
from app.schemas.games.SodaJsonSchema import SodaErrorEntry
from app.components.games.enums.GameStatus import GameContentStatus

# All Response from Database Layer (ORM -> JSON Response)

#ContentsWordPhonemeRead, Use for Junction table between word and phoneme
class ContentsWord_PhonemesResponse(BaseModel):
    contents_word_id : int
    phoneme_seq_order : int
    phoneme_id : int
    model_config = ConfigDict(from_attributes=True)

# Class return the original phoneme
class PhonemeResponse(BaseModel):
    id: int
    phoneme_value: str
    phoneme_position: int
    is_vowel: bool

    model_config = ConfigDict(from_attributes=True)

#ContentsWordRead
class ContentsWordResponse(BaseModel):
    id: int
    game_content_id: int
    word: str 
    syllabus: list[str] | None = None
    audio_url: str | None = None
    syllable_audio_url: list[str] | None = None
    soda_errors: list[SodaErrorEntry] | None = None
    pcc_score: float | None = None
    phonemes: list[ContentsWord_PhonemesResponse] = Field(
        default_factory=list,
        validation_alias=AliasChoices("phonemes", "phoneme_links"),
    )

    @field_validator("syllabus", mode="before")
    @classmethod
    def parse_syllabus(cls, v: Any) -> list[str] | None:
        if isinstance(v, str):
            return json.loads(v)
        return v

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

#GameContentRead
class GameContentResponse(BaseModel): 
    id : int
    game_progress_id : int
    status : GameContentStatus
    sentence : str
    img_url : str
    video_url : str | None = None
    sentence_audio_url : str | None = None
    tried_attempts : int = 0
    sentence_pcc_score : float | None = None
    words : list[ContentsWordResponse] = []
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

#GameProgressRead
class GameProgressResponse(BaseModel): 
    id : int
    game_id : int
    status : str
    game_at : datetime | None = None
    contents : list[GameContentResponse] = []
    model_config = ConfigDict(from_attributes=True)

class GameStartResponse(BaseModel):
    id : int
    child_id : int
    ref_game_id : int | None = None
    ref_category_id : int | None = None
    progress : GameProgressResponse

    @computed_field
    @property
    def game_content_ids(self) -> list[int]:
        """
        Returns level IDs (game_contents.id) ordered with 'incomplete' first,
        followed by 'skipped', and excluding 'completed'.
        """
        if not self.progress or not self.progress.contents:
            return []

        sorted_contents = sorted(self.progress.contents, key=lambda c: c.id)

        incomplete_ids = [
            c.id
            for c in sorted_contents
            if c.status == GameContentStatus.INCOMPLETE
        ]
        skipped_ids = [
            c.id
            for c in sorted_contents
            if c.status == GameContentStatus.SKIPPED
        ]

        return incomplete_ids + skipped_ids

    model_config = ConfigDict(from_attributes=True)

class GameCompletionResponse(BaseModel):
    id: int
    game_progress_id: int
    ovr_substitution: float
    ovr_omission: float
    ovr_distortion: float
    ovr_addition: float
    ovr_score: float
    avg_tried_attempt: float
    created_at: datetime | None = None
    updated_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

class GameListOverviewResponse(BaseModel):
    game_id: int
    child_id: int
    ref_game_id: int | None = None
    ref_category_id: int | None = None
    created_at: datetime | None = None
    progress_id: int
    progress_status: str
    game_at: datetime | None = None



#RefGameRead
# class RefGameResponse(BaseModel):
#     id: int
#     name: str
#     description: str | None = None
#     questions: dict[str, Any] | list[Any]
#     created_at: datetime | None = None

#     model_config = ConfigDict(from_attributes=True)


# Optional Request Schema: For updating a word's SODA result when child speaks
# class ContentsWordSodaUpdate(BaseModel):
#     substitution: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
#     addition: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
#     distortion: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
#     omission: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
#     score: int = Field(..., ge=0, le=100)