import os

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.RefCategoryModel import RefCategory
from app.schemas.RefCategorySchema import RefCategoryResponse

API_PREFIX = os.getenv("API_PREFIX")


router = APIRouter(prefix=f"{API_PREFIX}/ref-categories", tags=["ref-categories"])


@router.get("/", response_model=list[RefCategoryResponse])
def read_ref_categories(db: Session = Depends(get_db)) -> list[RefCategory]:
    return list(db.scalars(select(RefCategory)).all())


@router.get("/{category_id}", response_model=RefCategoryResponse)
def read_ref_category_by_id(category_id: int, db: Session = Depends(get_db)) -> RefCategory:
    category = db.scalar(
        select(RefCategory).where(RefCategory.id == category_id)
    )
    if category is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reference category not found",
        )
    return category
