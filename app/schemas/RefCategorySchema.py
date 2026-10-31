from pydantic import BaseModel, ConfigDict


class RefCategoryResponse(BaseModel):
    id: int
    name: str | None
    description: str | None

    model_config = ConfigDict(from_attributes=True)
