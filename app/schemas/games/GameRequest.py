# from enum import StrEnum
import json
from typing import Any
from pydantic import BaseModel, Field, field_validator
from app.schemas.games.QuestionParserSchema import ExtractedLevelItem
from app.schemas.games.SodaJsonSchema import SodaErrorDetail
from app.components.games.enums.GameStatus import GameContentStatus
from typing import Literal

# Request for creating a Game
class GameStartRequest(BaseModel):
    ref_game_id : int = Field(..., description="ID of the use category of game mode for this game session")
    child_id : int = Field(..., description="ID of the owner creating this game session")
    ref_category : int = Field(..., description="ID of the category of the question/course will be used for this game session")
    speed: Literal["normal", "slow"] = Field(
        default="normal",
        description="Speech speed for generated TTS audio: 'normal' or 'slow'",
    )
    generated_content: list[ExtractedLevelItem] = Field(
        ...,
        min_length=1,
        description="Generated game content levels including sentence, media URLs, words, and phonemes",
    )

    @field_validator("speed", mode="before")
    @classmethod
    def normalize_speed(cls, v: Any) -> Any:
        if isinstance(v, str):
            return v.strip().lower()
        return v

    @field_validator("generated_content", mode="before")
    @classmethod
    def parse_generated_content(cls, v: Any) -> Any:
        if isinstance(v, str):
            try:
                return json.loads(v)
            except Exception as e:
                raise ValueError(f"Invalid JSON string for generated_content: {e}")
        return v

# Request for Modified the table 'contents_word' (PATCH) (child)
class WordEvaluationInput(BaseModel):
    # contents_word_id : int = Field(description="Id of the row in contents_word, it represeny one of the word(s) that used by particular level ")
    word: str = Field(max_length=30, description="Word text content to match with table contents_word column word")
    substitution : SodaErrorDetail | None = None
    addition : SodaErrorDetail | None = None
    distortion : SodaErrorDetail | None = None
    omission : SodaErrorDetail | None = None
    pcc_score: int | None = Field(
            default=None,
            ge=0,
            le=100,
            description="Defaults to None; required as a number (0-100) when status is 'completed'",
        )


# Reuest for Modified the table 'game_contents' (PATCH) (parent)
class GameContentPatchRequest(BaseModel):
    game_content_id : int = Field(
        description="ID of the row in table game_contents to update"
    )
    status : GameContentStatus = Field(
        description="Target status to chnage from 'incomplete' to 'completed' or 'skipped'"
    )
    tried_attempts : int= Field(
        ge=0,
        description="Total attempts taken on this level, overwrites game_contents.tried_attempts",
    )
    words : list[WordEvaluationInput] = Field(
        default_factory=list,
        description="SODA and pre-calculated pcc_score for each word in this level (ignore if skipped)"
    )


class GameContentBatchPatchRequest(BaseModel):
    items: list[GameContentPatchRequest] = Field(
        min_length=1,
        description="List of game_content updates for batch processing",
    )

class GameCompletionCreateRequest(BaseModel):
    game_id: int = Field(gt=0, description="ID of the row in table 'game'")