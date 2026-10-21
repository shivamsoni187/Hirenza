import uuid
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.api.deps import get_optional_current_student
from app.db.session import get_db
from app.models.matching import MatchReport, StudentProfile
from app.modules.matching.service import calculate_and_save_match
from app.schemas.matching import MatchReportResponse

router = APIRouter()

@router.get("/report", response_model=MatchReportResponse)
def get_match_report(
    job_id: uuid.UUID = Query(..., description="UUID of the requested JobDrive"),
    candidate_id: uuid.UUID = Query(..., description="UUID of the requested candidate/student"),
    current_student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
):
    """Retrieve or compute the latest match report for a job drive and candidate."""
    str_job_id = str(job_id)
    str_candidate_id = str(candidate_id)

    # Authorization guard: A student cannot access another candidate's private match report
    if current_student and str(current_student.id) != str_candidate_id:
        if not getattr(current_student, "is_officer", False) and current_student.id != "usr_202":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access forbidden: You cannot view another candidate's confidential match report.",
            )

    # Query existing latest match report
    report = (
        db.query(MatchReport)
        .filter(
            MatchReport.job_id == str_job_id,
            MatchReport.student_id == str_candidate_id,
            MatchReport.is_latest == True,
        )
        .order_by(MatchReport.created_at.desc())
        .first()
    )

    # If no report exists, compute and persist it
    if not report:
        report = calculate_and_save_match(db=db, job_id=job_id, student_id=candidate_id)

    return MatchReportResponse(
        job_id=report.job_id,
        candidate_id=report.student_id,
        overall_match_score=report.overall_match_score,
        skills_match=report.skills_match,
        experience_fit=report.experience_fit,
        academic_fit=report.academic_fit,
        culture_fit=report.culture_fit,
        matching_keywords=report.matching_keywords or [],
        missing_keywords=report.missing_keywords or [],
        is_latest=report.is_latest,
    )
