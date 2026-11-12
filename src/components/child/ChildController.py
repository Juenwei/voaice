
import os

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.ChildModel import Child
from app.schemas.ChildRequest import (
    ChildCreateRequest,
    ChildUpdateRequest,
)
from app.schemas.ChildResponse import ChildResponse

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(
    prefix=f"{API_PREFIX}/children",
    tags=["Children"],
)


# GET: Retrieve all children belonging to a parent
@router.get("/", response_model=list[ChildResponse])
def get_children(
    user_id: str,
    db: Session = Depends(get_db),
):
    children = (
        db.query(Child)
        .filter(Child.user_id == user_id)
        .all()
    )

    return children


# GET: Retrieve one child
@router.get("/{child_id}", response_model=ChildResponse)
def get_child(
    child_id: int,
    user_id: str,
    db: Session = Depends(get_db),
):
    child = (
        db.query(Child)
        .filter(
            Child.id == child_id,
            Child.user_id == user_id,
        )
        .first()
    )

    if not child:
        raise HTTPException(
            status_code=404,
            detail="Child not found",
        )

    return child


# POST: Add a new child
@router.post("/", response_model=ChildResponse, status_code=201)
def create_child(
    user_id: str,
    request: ChildCreateRequest,
    db: Session = Depends(get_db),
):
    child = Child(
        user_id=user_id,
        **request.model_dump(),
    )

    db.add(child)
    db.commit()
    db.refresh(child)

    return child


# PUT: Update child information
@router.put("/{child_id}", response_model=ChildResponse)
def update_child(
    child_id: int,
    user_id: str,
    request: ChildUpdateRequest,
    db: Session = Depends(get_db),
):
    child = (
        db.query(Child)
        .filter(
            Child.id == child_id,
            Child.user_id == user_id,
        )
        .first()
    )

    if not child:
        raise HTTPException(
            status_code=404,
            detail="Child not found",
        )

    update_data = request.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(child, key, value)

    db.commit()
    db.refresh(child)

    return child


# DELETE: Delete a child
@router.delete("/{child_id}")
def delete_child(
    child_id: int,
    user_id: str,
    db: Session = Depends(get_db),
):
    child = (
        db.query(Child)
        .filter(
            Child.id == child_id,
            Child.user_id == user_id,
        )
        .first()
    )

    if not child:
        raise HTTPException(
            status_code=404,
            detail="Child not found",
        )

    db.delete(child)
    db.commit()

    return {
        "message": "Child deleted successfully",
        "child_id": child_id,
    }
