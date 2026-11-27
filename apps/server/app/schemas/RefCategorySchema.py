from pydantic import BaseModel, ConfigDict


class RefCategoryResponse(BaseModel):
    id: int
    name: str | None
    description: str | None
    stars: int = 0
    total_stars: int = 12
    totalStars: int = 12

    model_config = ConfigDict(from_attributes=True)
