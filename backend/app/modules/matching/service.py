import re
import uuid
from typing import Union
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from app.models.matching import JobDrive, MatchReport, Resume, StudentProfile

def calculate_and_save_match(
    db: Session,
    job_id: Union[uuid.UUID, str],
    student_id: Union[uuid.UUID, str],
) -> MatchReport:
    """Calculates and persists a new MatchReport for a given job and student.
    
    1. Fetches requested JobDrive.
    2. Fetches StudentProfile and student's active Resume.
    3. Normalizes whitespace and avoids duplicate skill matches.
    4. Compares resume.extracted_skills with job.skills_required case-insensitively.
    5. Computes skills_score, academic_fit, and overall_match_score.
    6. Sets previous MatchReport records for this pair to is_latest=False.
    7. Persists and returns the new MatchReport with is_latest=True, with rollback protection.
    """
    str_job_id = str(job_id)
    str_student_id = str(student_id)

    # 1. Fetch the requested JobDrive
    job = db.query(JobDrive).filter(JobDrive.id == str_job_id).first()
    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"JobDrive not found for id: {str_job_id}",
        )

    # 2. Fetch the StudentProfile and active Resume
    student = db.query(StudentProfile).filter(StudentProfile.id == str_student_id).first()
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"StudentProfile not found for id: {str_student_id}",
        )

    # Look up student's active resume via relationship or query
    active_resume = next((r for r in student.resumes if r.is_active), None)
    if not active_resume:
        active_resume = (
            db.query(Resume)
            .filter(Resume.student_id == str_student_id, Resume.is_active == True)
            .first()
        )

    if not active_resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No active Resume found for student id: {str_student_id}",
        )

    # 3. Normalize whitespace and deduplicate skills
    resume_skills_lower = set()
    for s in (active_resume.extracted_skills or []):
        if isinstance(s, str) and s.strip():
            norm_res = re.sub(r"\s+", " ", s.strip()).lower()
            resume_skills_lower.add(norm_res)

    seen_job_skills = set()
    job_skills = []
    for s in (job.skills_required or []):
        if isinstance(s, str) and s.strip():
            normalized_req = re.sub(r"\s+", " ", s.strip())
            if normalized_req.lower() not in seen_job_skills:
                seen_job_skills.add(normalized_req.lower())
                job_skills.append(normalized_req)

    matching_keywords = []
    missing_keywords = []

    for req_skill in job_skills:
        if req_skill.lower() in resume_skills_lower:
            matching_keywords.append(req_skill)
        else:
            missing_keywords.append(req_skill)

    # 4 & 5. Compute skills_score handling empty required skills safely
    if len(job_skills) == 0:
        skills_score = 100.0
    else:
        skills_score = (len(matching_keywords) / len(job_skills)) * 100.0

    # 6. Calculate academic fit
    job_min_cgpa = float(job.min_cgpa) if job.min_cgpa is not None else 0.0
    student_cgpa = student.cgpa
    if student_cgpa is None and hasattr(active_resume, "detected_cgpa") and active_resume.detected_cgpa is not None:
        student_cgpa = active_resume.detected_cgpa
    student_cgpa = float(student_cgpa) if student_cgpa is not None else None

    if job_min_cgpa <= 0.0:
        academic_fit = 95.0
    elif student_cgpa is None:
        academic_fit = 50.0
    elif student_cgpa >= job_min_cgpa:
        academic_fit = 95.0
    else:
        academic_fit = max(50.0, (student_cgpa / job_min_cgpa) * 90.0)

    # 7. Calculate overall_match_score = (skills_score * 0.70) + (academic_fit * 0.30)
    overall_match_score = (skills_score * 0.70) + (academic_fit * 0.30)

    try:
        # 8. Set previous MatchReport records for same job/student pair to is_latest=False
        db.query(MatchReport).filter(
            MatchReport.job_id == str_job_id,
            MatchReport.student_id == str_student_id,
            MatchReport.is_latest == True,
        ).update({"is_latest": False})

        # 9. Save new MatchReport with is_latest=True
        new_report = MatchReport(
            id=str(uuid.uuid4()),
            job_id=str_job_id,
            student_id=str_student_id,
            overall_match_score=round(overall_match_score, 2),
            skills_match=round(skills_score, 2),
            experience_fit=88.0,
            academic_fit=round(academic_fit, 2),
            culture_fit=90.0,
            matching_keywords=matching_keywords,
            missing_keywords=missing_keywords,
            is_latest=True,
        )

        db.add(new_report)
        # 10. Commit using project's transaction conventions
        db.commit()
        db.refresh(new_report)
        return new_report
    except Exception:
        db.rollback()
        raise


class MatchingService:
    """Service class exposing matching calculation and persistence operations."""

    @staticmethod
    def calculate_and_save_match(
        db: Session,
        job_id: Union[uuid.UUID, str],
        student_id: Union[uuid.UUID, str],
    ) -> MatchReport:
        return calculate_and_save_match(db=db, job_id=job_id, student_id=student_id)

