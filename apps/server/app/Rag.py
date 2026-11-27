"""Practice guidance API route backed by the RAG services."""

import os
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query, status
from google.genai.errors import APIError
from pydantic import BaseModel
from pymongo.errors import PyMongoError
from sqlalchemy.orm import Session

from app.analytics import AnalyticsResponse, get_child_analytics
from app.database import get_db
from app.models.ChildModel import Child
from app.services.rag.RagConfig import RagConfigurationError
from app.services.rag.RagOutputGuardrail import (
    PracticeGuidanceGuardrailError,
)
from app.services.rag.RagService import (
    PracticeGuidanceCitationError,
    PracticeDataUnavailableError,
    get_practice_guidance,
)

API_PREFIX = os.getenv("API_PREFIX")

router = APIRouter(
    prefix=f"{API_PREFIX}/analytics",
    tags=["practice guidance"],
)


class PracticeGuidanceCitation(BaseModel):
    source: str
    page: int | None = None
    response_generation: Literal["initial", "regenerated"]
    regeneration_reason: str | None = None


class PracticeGuidanceResponse(BaseModel):
    target_summary: str
    answer: str
    citations: list[PracticeGuidanceCitation]


@router.get(
    "/{child_id}/practice-guidance",
    response_model=PracticeGuidanceResponse | None,
    summary="Retrieve source-backed practice guidance for a child",
)
def get_child_practice_guidance(
    child_id: int = Path(gt=0),
    regenerate: bool = Query(False, description="Force re-generation and update database cache"),
    only_cached: bool = Query(False, description="Only return cached guidance from DB, do not run AI generation"),
    db: Session = Depends(get_db),
) -> PracticeGuidanceResponse | None:
    """Return document-grounded practice guidance for measured game errors.

    Persists generated guidance in child.recommendation so subsequent loads
    are fast and do not re-run Gemini LLM calls unless requested.
    """
    child = db.query(Child).filter(Child.id == child_id).first()
    if not child:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Child not found.",
        )

    if not regenerate and child.recommendation:
        return PracticeGuidanceResponse(**child.recommendation)

    if only_cached:
        return None

    analytics: AnalyticsResponse = get_child_analytics(child_id=child_id, db=db)
    if not analytics.completed_games:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Complete a game before requesting personalized guidance.",
        )
    if not analytics.unlocked:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Complete {analytics.unlock_threshold} games to unlock "
                "personalized practice guidance."
            ),
        )

    try:
        guidance = get_practice_guidance(analytics)
        child.recommendation = guidance
        db.commit()
        return PracticeGuidanceResponse(**guidance)
    except RagConfigurationError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(error),
        ) from error
    except PracticeDataUnavailableError as error:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(error),
        ) from error
    except PracticeGuidanceCitationError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "The guidance model returned a citation that could not be "
                "verified against retrieved sources. Please retry."
            ),
        ) from error
    except PracticeGuidanceGuardrailError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=(
                "The generated guidance did not pass safety and evidence "
                "review. Please retry."
            ),
        ) from error
    except PyMongoError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "The MongoDB RAG store is unavailable. Check its URI, network "
                "access, credentials, and Atlas Vector Search index."
            ),
        ) from error
    except APIError as error:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=(
                "Gemini could not process the RAG request. Check the API key "
                "and usage limits."
            ),
        ) from error
