from typing import Literal
from pydantic import BaseModel, Field


# Legacy schema kept for backward compatibility if referenced
class SodaErrorDetail(BaseModel):
    exists: bool = Field(default=False, description="True if this SODA error occurred")
    target: str | None = Field(default=None, description="Target phoneme e.g. '/k/'")
    recorded: str | None = Field(default=None, description="Spoken phoneme e.g. '/t/', or None")


class SodaErrorEntry(BaseModel):
    """
    Item inside soda_errors JSONB array:
    - type: "O" (Omission), "S" (Substitution), "A" (Addition), "D" (Distortion)
    - target: str | None
    - recorded: str | None
    - attempt: int (ge=1, le=5)
    - recovered: bool
    """

    type: Literal["O", "S", "A", "D"] = Field(
        ...,
        description="SODA error type: 'O' (Omission), 'S' (Substitution), 'A' (Addition), 'D' (Distortion)",
    )
    target: str | None = Field(
        default=None,
        description="Target phoneme or segment (nullable)",
    )
    recorded: str | None = Field(
        default=None,
        description="Recorded/spoken phoneme or segment (nullable)",
    )
    attempt: int = Field(
        ...,
        ge=1,
        le=5,
        description="Attempt number when error occurred (1 to 5)",
    )
    recovered: bool = Field(
        default=False,
        description="True if child successfully self-corrected/recovered on a subsequent attempt",
    )
