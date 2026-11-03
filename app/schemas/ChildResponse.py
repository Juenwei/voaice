
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class ChildResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: str | None = None
    name: str
    gender: str | None = None
    avatar: str | None = None
    dob: date
    accumulated_stars: Decimal
    created_at: datetime
    updated_at: datetime
    insight: str | None = None
