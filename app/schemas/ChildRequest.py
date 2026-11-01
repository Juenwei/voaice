
from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class ChildCreateRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    gender: str | None = None
    avatar: str | None = None
    dob: date
    insight: str | None = None


class ChildUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    gender: str | None = None
    avatar: str | None = None
    dob: date | None = None
    insight: str | None = None


class ChildRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
