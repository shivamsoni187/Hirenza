"""Matching and candidate fit evaluation endpoints."""

import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user_optional
from app.db.session import get_db
from app.modules.matching.models import MatchReport
from app.modules.matching.service import MatchingService
from app.modules.users.models import User
from app.schemas.matching import MatchReportResponse

router = APIRouter()


@router.get("/report", response_model=MatchReportResponse)
def get_match_report(
    job_id: uuid.UUID = Query(..., description="UUID of the requested JobDrive"),
    candidate_id: uuid.UUID = Query(..., description="UUID of the requested candidate/student"),
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db),
):
    """Retrieve or compute the latest match report for a job drive and candidate.

    Enforces strict authorization: students may only view their own reports.
    Placement officers may inspect any candidate report.
    """
    # Authorization guard: If authenticated as student, can only view own reports
    if current_user:
        if current_user.role == "student" and current_user.id != candidate_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: You cannot view another candidate's confidential match report.",
            )
    else:
        # Require authentication to access match reports
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required to view match reports.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Query existing latest match report
    report = db.execute(
        select(MatchReport)
        .where(
            MatchReport.job_id == job_id,
            MatchReport.student_id == candidate_id,
            MatchReport.is_latest == True,  # noqa: E712
        )
        .order_by(MatchReport.created_at.desc())
    ).scalar_one_or_none()

    # If no report exists, compute and persist it
    if not report:
        report = MatchingService.calculate_match(
            db=db,
            student_id=candidate_id,
            job_id=job_id,
        )

    return MatchReportResponse(
        job_id=str(report.job_id),
        candidate_id=str(report.student_id),
        overall_match_score=float(report.overall_match_score),
        skills_match=float(report.skills_match),
        experience_fit=float(report.experience_fit),
        academic_fit=float(report.academic_fit),
        culture_fit=float(report.culture_fit),
        matching_keywords=report.matching_keywords or [],
        missing_keywords=report.missing_keywords or [],
        is_latest=report.is_latest,
    )
