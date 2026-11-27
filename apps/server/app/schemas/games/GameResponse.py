import json
from typing import Any

from pydantic import BaseModel, Field, ConfigDict, AliasChoices, field_validator, model_validator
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
    model_config = ConfigDict(from_attributes=True)

class GameStartResponse(BaseModel):
    id : int
    child_id : int
    ref_game_id : int | None = None
    ref_category_id : int | None = None
    progress : GameProgressResponse
    game_content_ids : list[int] = Field(default_factory=list)

    @model_validator(mode="before")
    @classmethod
    def extract_game_content_ids(cls, data: Any) -> Any:
        if isinstance(data, dict):
            return data

        progress_obj = getattr(data, "progress", None)
        raw_contents = getattr(progress_obj, "contents", None) if progress_obj else None
        computed_ids: list[int] = []

        if raw_contents:
            sorted_contents = sorted(raw_contents, key=lambda c: c.id)
            incomplete_ids = [
                c.id
                for c in sorted_contents
                if str(c.status) == GameContentStatus.INCOMPLETE.value or c.status == GameContentStatus.INCOMPLETE
            ]
            skipped_ids = [
                c.id
                for c in sorted_contents
                if str(c.status) == GameContentStatus.SKIPPED.value or c.status == GameContentStatus.SKIPPED
            ]
            computed_ids = incomplete_ids + skipped_ids

        return {
            "id": getattr(data, "id", None),
            "child_id": getattr(data, "child_id", None),
            "ref_game_id": getattr(data, "ref_game_id", None),
            "ref_category_id": getattr(data, "ref_category_id", None),
            "progress": progress_obj,
            "game_content_ids": computed_ids,
        }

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


class IncompleteCategoryRefCategoryInfo(BaseModel):
    id: int
    name: str | None = None
    image_url: str | None = Field(
        default=None,
        validation_alias=AliasChoices("image_url", "img_url"),
    )
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class IncompleteCategoryRefGameInfo(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)


class IncompleteCategoryGameInfo(BaseModel):
    id: int
    updated_date: datetime | None = Field(
        default=None,
        validation_alias=AliasChoices("updated_date", "updated_at"),
    )
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class IncompleteCategoryGameContentSummary(BaseModel):
    completed_count: int = 0
    total_count: int = 0


class IncompleteCategoryProgressResponse(BaseModel):
    ref_category: IncompleteCategoryRefCategoryInfo | None = None
    ref_game: IncompleteCategoryRefGameInfo | None = None
    game: IncompleteCategoryGameInfo | None = None
    game_content: IncompleteCategoryGameContentSummary | None = None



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