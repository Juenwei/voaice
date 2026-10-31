from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class RefGameResponse(BaseModel):
    id: int
    name: str
    description: str | None
    questions: Any

    model_config = ConfigDict(from_attributes=True)
