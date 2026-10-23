"""Student progress and learning roadmap API router."""

import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional
from app.db.session import get_db
from app.modules.auth.dependencies import require_student
from app.modules.student_progress.schemas import (
    RoadmapPhaseRead,
    StudentReadinessResponse,
    StudentTopicProgressRead,
    TopicProgressToggleRequest,
)
from app.modules.student_progress.service import StudentProgressService
from app.modules.users.models import User

router = APIRouter(prefix="/student-progress", tags=["Student Progress"])


@router.get("/status", summary="Check student_progress module readiness")
def student_progress_status():
    """Endpoint checking student_progress module readiness."""
    return {"module": "student_progress", "status": "placeholder"}


@router.get(
    "/roadmap",
    response_model=List[RoadmapPhaseRead],
    summary="Get learning roadmap curriculum phases with student completion status",
    description="Returns full curriculum phases with completion metrics. Supports optional student authentication.",
)
def get_roadmap(
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional),
) -> List[RoadmapPhaseRead]:
    """Returns full curriculum phases with user completion status (supports optional auth)."""
    student_id = current_user.id if current_user and current_user.role == "student" else None
    return StudentProgressService.get_roadmap(db, student_id=student_id)


@router.post(
    "/roadmap/topics/{topic_id}/toggle",
    response_model=StudentTopicProgressRead,
    status_code=status.HTTP_200_OK,
    summary="Toggle student completion status for a roadmap topic",
    description="Inserts or updates the student's completion state for a given topic milestone.",
)
def toggle_topic_progress(
    topic_id: uuid.UUID,
    payload: TopicProgressToggleRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
) -> StudentTopicProgressRead:
    """Toggles completion status for a topic (requires student role)."""
    return StudentProgressService.toggle_topic_progress(
        db=db,
        student_id=current_user.id,
        topic_id=topic_id,
        is_completed=payload.is_completed,
    )


@router.get(
    "/readiness",
    response_model=StudentReadinessResponse,
    summary="Get student readiness score and topic stats",
    description="Calculates and returns the student dynamic readiness score (0-100) and completion stats.",
)
def get_readiness(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_student),
) -> StudentReadinessResponse:
    """Returns student readiness score and topic stats (requires student role)."""
    stats = StudentProgressService.calculate_readiness_score(
        db=db,
        student_id=current_user.id,
    )
    return StudentReadinessResponse(**stats)
