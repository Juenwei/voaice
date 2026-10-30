from typing import Any

from pydantic import BaseModel,Field, ConfigDict,computed_field
from datetime import datetime
from app.schemas.games.SodaJsonSchema import SodaErrorDetail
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
    game_content_id : int
    word : str 
    syllabus : str 
    substitution : SodaErrorDetail | None = None
    addition : SodaErrorDetail | None = None
    distortion: SodaErrorDetail | None = None
    omission : SodaErrorDetail | None = None
    pcc_score : float | None = None
    phonemes: list[ContentsWord_PhonemesResponse] = []
    model_config = ConfigDict(from_attributes=True)

# Optional Request Schema: For updating a word's SODA result when child speaks
class ContentsWordSodaUpdate(BaseModel):
    substitution: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
    addition: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
    distortion: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
    omission: SodaErrorDetail = Field(default_factory=SodaErrorDetail)
    score: int = Field(..., ge=0, le=100)

#GameContentRead
class GameContentResponse(BaseModel): 
    id : int
    game_progress_id : int
    status : GameContentStatus
    sentence : str 
    img_url : str
    video_url : str | None = None
    tried_attempts : int = 0
    sentence_pcc_score : float | None = None
    words : list[ContentsWordResponse] = []
    model_config = ConfigDict(from_attributes=True)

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

#RefGameRead
class RefGameResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    questions: dict[str, Any] | list[Any]
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)

class GameResumeResponse(BaseModel):
    id: int
    child_id: int
    ref_game_id: int | None = None
    ref_category_id: int | None = None
    created_at: datetime | None = None
    resume_game_content_id: int
    progress: GameProgressResponse

    model_config = ConfigDict(from_attributes=True)

class GameCompletionResponse(BaseModel):
    id: int
    game_progress_id: int
    avg_substitution: float
    avg_omission: float
    avg_distortion: float
    avg_addition: float
    avg_score: float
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