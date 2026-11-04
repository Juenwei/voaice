from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class ChildResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: str
    name: str
    gender: str | None = None
    avatar: str | None = None
    dob: date
    accumulated_stars: int = 0
    created_at: datetime
    updated_at: datetime
    insight: str | None = None
    streak_days: int = 0
    level: str = "Beginner Articulation"
    therapist_name: str | None = None
    target_sounds: list[str] = Field(default_factory=list)

    @field_validator("target_sounds", mode="before")
    @classmethod
    def set_target_sounds(cls, v):
        return v if v is not None else []

    @field_validator("level", mode="before")
    @classmethod
    def set_level(cls, v):
        return v or "Beginner Articulation"
