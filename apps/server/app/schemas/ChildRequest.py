from datetime import date
from pydantic import BaseModel, Field


class ChildCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    gender: str | None = None
    avatar: str | None = None
    dob: date
    insight: str | None = None
    level: str | None = "Beginner Articulation"
    therapist_name: str | None = None
    target_sounds: list[str] | None = None
    streak_days: int = 0


class ChildStarsIncrementRequest(BaseModel):
    """Body for PATCH /children/{child_id}/stars (atomic increment of accumulated_stars)."""
    amount: int = Field(..., gt=0, le=100, description="Number of stars to add")


class ChildUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    gender: str | None = None
    avatar: str | None = None
    dob: date | None = None
    insight: str | None = None
    level: str | None = None
    therapist_name: str | None = None
    target_sounds: list[str] | None = None
    streak_days: int | None = None
