from pydantic import BaseModel, Field

# This class serve for the mapping from JSON to PyClass, for table "contents_word"
# Schema class for the JSONB from s,o,d,a errors metrics
class SodaErrorDetail(BaseModel):
    exists: bool = Field(default=False, description="True if this SODA error occurred")
    target: str | None = Field(default=None, description="Target phoneme e.g. '/k/'")
    recorded: str | None = Field(default=None, description="Spoken phoneme e.g. '/t/', or None")