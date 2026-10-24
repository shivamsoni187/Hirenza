"""Matching API router providing candidate-to-job fit reports and evaluations."""

import uuid
from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import require_student
from app.modules.matching.models import MatchReport
from app.modules.matching.schemas import MatchReportRead
from app.modules.matching.service import MatchingService
from app.modules.users.models import StudentProfile, User

router = APIRouter(prefix="/matching", tags=["Matching"])


class MatchCalculateRequest(BaseModel):
    job_id: uuid.UUID


@router.get("/status")
def matching_status():
    """Endpoint checking matching module readiness and status."""
    return {"module": "matching", "status": "placeholder"}


@router.post("/calculate", response_model=MatchReportRead, status_code=status.HTTP_201_CREATED)
def calculate_match_report(
    payload: MatchCalculateRequest,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Calculates and persists a fresh MatchReport for the authenticated student against a job drive."""
    return MatchingService.calculate_match(
        db=db,
        student_id=current_user.id,
        job_id=payload.job_id,
    )


@router.get("/report/{job_id}", response_model=MatchReportRead)
def get_latest_match_report(
    job_id: uuid.UUID,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Retrieves the latest match report for the authenticated student and job drive, or calculates it."""
    student_profile = db.execute(
        select(StudentProfile).where(StudentProfile.user_id == current_user.id)
    ).scalar_one_or_none()
    active_resume_id = student_profile.active_resume_id if student_profile else None

    report = db.execute(
        select(MatchReport)
        .where(
            MatchReport.job_id == job_id,
            MatchReport.student_id == current_user.id,
            MatchReport.is_latest == True,  # noqa: E712
        )
        .order_by(MatchReport.created_at.desc())
    ).scalar_one_or_none()

    # If the cached report was generated for a different resume, recalculate for active resume
    if report and active_resume_id and report.resume_id != active_resume_id:
        report = None

    if not report:
        report = MatchingService.calculate_match(
            db=db,
            student_id=current_user.id,
            job_id=job_id,
        )

    return report
