"""Candidate Rankings API endpoints for placement officer talent discovery."""

from datetime import datetime
from decimal import Decimal
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.modules.applications.models import Application
from app.modules.auth.dependencies import require_placement_officer
from app.modules.jobs.models import JobDrive
from app.modules.matching.models import MatchReport
from app.modules.resumes.models import Resume
from app.modules.users.models import StudentProfile, User

router = APIRouter()

# Map canonical database application status to user-friendly UI display labels
STATUS_DISPLAY_MAP = {
    "APPLIED": "Under Review",
    "UNDER_REVIEW": "Under Review",
    "SHORTLISTED": "Shortlisted",
    "INTERVIEW_SCHEDULED": "Interview Scheduled",
    "SELECTED": "Selected",
    "REJECTED": "Rejected",
}


class CandidateRankingItem(BaseModel):
    """Candidate ranking item preserving both legacy mock contract and frontend UI fields."""

    id: str
    application_id: uuid.UUID
    student_id: uuid.UUID
    job_id: uuid.UUID
    name: str
    avatar: Optional[str] = None
    email: str
    department: str
    cgpa: Optional[float] = None
    match_score: Optional[float] = None
    matchScore: Optional[float] = None
    skills: List[str] = []
    status: str
    targetJob: Optional[str] = None
    appliedDate: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


@router.get(
    "/rankings",
    response_model=List[CandidateRankingItem],
    status_code=status.HTTP_200_OK,
    summary="Get candidate rankings by job drive",
    description="Retrieves actual student applicants for a job drive ranked deterministically by match score.",
)
def get_candidate_rankings(
    job_id: Optional[str] = Query(None, description="Job drive UUID or 'all' for all drives"),
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> List[CandidateRankingItem]:
    """Retrieves ranked candidate applicants for a specific placement drive or all drives."""
    drive_uuid: Optional[uuid.UUID] = None
    filter_by_drive = False

    # 1. Parse and validate job_id parameter
    if job_id and job_id.strip().lower() != "all":
        filter_by_drive = True
        try:
            drive_uuid = uuid.UUID(job_id.strip())
        except (ValueError, AttributeError):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid job drive ID '{job_id}'. Must be a valid UUID.",
            )

        # Verify job drive exists in database
        job_exists = db.query(JobDrive.id).filter(JobDrive.id == drive_uuid).first()
        if not job_exists:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Campus placement drive '{job_id}' not found.",
            )

    # 2. Query only students who actually submitted an Application
    query = (
        db.query(Application)
        .options(
            joinedload(Application.job_drive),
            joinedload(Application.resume),
            joinedload(Application.student).joinedload(User.student_profile),
        )
    )

    if filter_by_drive and drive_uuid:
        query = query.filter(Application.job_id == drive_uuid)

    applications = query.all()
    if not applications:
        return []

    # 3. Retrieve latest MatchReports for the queried job and students (is_latest=True)
    report_query = db.query(MatchReport).filter(MatchReport.is_latest == True)
    if filter_by_drive and drive_uuid:
        report_query = report_query.filter(MatchReport.job_id == drive_uuid)

    match_reports = report_query.all()
    latest_report_by_pair = {
        (report.job_id, report.student_id): report for report in match_reports
    }

    # 4. Transform applications into CandidateRankingItem and resolve match scores
    candidates = []
    for app in applications:
        student = app.student
        profile: Optional[StudentProfile] = student.student_profile if student else None
        job: Optional[JobDrive] = app.job_drive
        resume: Optional[Resume] = app.resume

        # Score Selection Hierarchy:
        # Priority 1: MatchReport.overall_match_score (latest evaluation)
        # Priority 2: Application.match_score_snapshot (captured at application time)
        # Priority 3: None (Never use readiness_score or invent a value)
        match_report = latest_report_by_pair.get((app.job_id, app.student_id))
        resolved_score: Optional[float] = None

        if match_report and match_report.overall_match_score is not None:
            resolved_score = round(float(match_report.overall_match_score), 2)
        elif app.match_score_snapshot is not None:
            resolved_score = round(float(app.match_score_snapshot), 2)

        cgpa_val: Optional[float] = (
            round(float(profile.cgpa), 2) if profile and profile.cgpa is not None else None
        )
        student_name = (
            profile.full_name
            if profile and profile.full_name
            else (student.email.split("@")[0] if student else "Candidate")
        )
        avatar_val = profile.avatar_url if profile and profile.avatar_url else None
        dept_val = profile.department if profile and profile.department else "Engineering"
        skills_list = (
            resume.extracted_skills if resume and isinstance(resume.extracted_skills, list) else []
        )
        display_status = STATUS_DISPLAY_MAP.get(app.status, app.status.replace("_", " ").title())
        applied_date_str = app.applied_at.strftime("%Y-%m-%d") if app.applied_at else None

        ranking_item = CandidateRankingItem(
            id=str(app.id),
            application_id=app.id,
            student_id=app.student_id,
            job_id=app.job_id,
            name=student_name,
            avatar=avatar_val,
            email=student.email if student else "",
            department=dept_val,
            cgpa=cgpa_val,
            match_score=resolved_score,
            matchScore=resolved_score,
            skills=skills_list,
            status=display_status,
            targetJob=job.title if job else None,
            appliedDate=applied_date_str,
        )

        candidates.append({
            "item": ranking_item,
            "score": resolved_score,
            "cgpa": cgpa_val,
            "applied_at": app.applied_at.timestamp() if app.applied_at else 0.0,
            "app_id": str(app.id),
        })

    # 5. Deterministic sorting:
    # Primary: match_score descending (None ranked last)
    # Tie-breaker 1: cgpa descending (None ranked last)
    # Tie-breaker 2: applied_at ascending (earlier applicant ranked first)
    # Tie-breaker 3: application_id ascending (strictly unique tie-breaker)
    candidates.sort(
        key=lambda c: (
            -(c["score"] if c["score"] is not None else -1.0),
            -(c["cgpa"] if c["cgpa"] is not None else -1.0),
            c["applied_at"],
            c["app_id"],
        )
    )

    return [c["item"] for c in candidates]
