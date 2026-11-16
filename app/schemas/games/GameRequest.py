# from enum import StrEnum
import json
from typing import Any
from pydantic import BaseModel, Field, field_validator
from app.schemas.games.QuestionParserSchema import ExtractedLevelItem
from app.schemas.games.SodaJsonSchema import SodaErrorDetail, SodaErrorEntry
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
    word: str = Field(
        ...,
        min_length=1,
        max_length=30,
        description="Word text content (case-insensitive match against contents_word.word)",
    )
    soda_errors: list[SodaErrorEntry] | None = Field(
        default=None,
        max_length=3,
        description="List of up to 3 SODA errors for this word (1 per attempt)",
    )
    pcc_score: float | None = Field(
        default=None,
        ge=0,
        le=100,
        description="Percentage of Consonants Correct (0-100)",
    )


# Request body for PATCH /api/v1/games/content/{game_content_id}
class GameContentPatchItem(BaseModel):
    tried_attempts: int = Field(
        ...,
        ge=1,
        le=5,
        description="Total attempts taken on this level (1 to 5)",
    )
    status: Literal["incomplete", "completed", "skipped"] = Field(
        ...,
        description="Target status for this level: 'incomplete', 'completed', or 'skipped'",
    )
    words: list[WordEvaluationInput] = Field(
        default_factory=list,
        description="Word evaluations for this level",
    )


# Alias for backward compatibility
GameContentPatchRequest = GameContentPatchItem


class GameContentBatchPatchItem(GameContentPatchItem):
    game_content_id: int = Field(
        ...,
        gt=0,
        description="ID of the game_contents row to update",
    )


class GameContentBatchPatchRequest(BaseModel):
    items: list[GameContentBatchPatchItem] = Field(
        min_length=1,
        description="List of game_content updates for batch processing",
    )

class GameCompletionCreateRequest(BaseModel):
    game_id: int = Field(gt=0, description="ID of the row in table 'game'")