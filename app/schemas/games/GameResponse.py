from typing import Any

from pydantic import BaseModel,Field, ConfigDict
from datetime import datetime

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
    position: int
    is_vowel: bool

    model_config = ConfigDict(from_attributes=True)

#ContentsWordRead
class ContentsWordResponse(BaseModel):
    id: int
    game_content_id : int
    word : str 
    syllabus : str 
    substitution : bool | None = None
    addition : bool | None = None
    distortion: bool | None = None
    omission : bool | None = None
    score : float | None = None
    phonemes: list[ContentsWord_PhonemesResponse] = []
    model_config = ConfigDict(from_attributes=True)

#GameContentRead
class GameContentResponse(BaseModel): 
    id : int
    game_progresses_id : int
    status : str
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
    # child_id : int
    ref_game_id : int | None = None
    ref_category_id : int | None = None
    progress : GameProgressResponse
    model_config = ConfigDict(from_attributes=True)

#RefGameRead
class RefGameResponse(BaseModel):
    id: int
    name: str
    description: str | None = None
    questions: dict[str, Any] | list[Any]
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)