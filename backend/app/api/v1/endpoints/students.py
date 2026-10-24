"""Student profile, resume, and skill-gap endpoints."""

import re
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_optional_current_student
from app.db.session import get_db
from app.modules.auth.dependencies import require_student
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.student_progress.schemas import RoadmapPhaseRead
from app.modules.student_progress.service import StudentProgressService
from app.modules.users.models import StudentProfile, User

router = APIRouter()


@router.get("/me")
def get_current_student_profile(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Retrieve authenticated student profile information."""
    student = db.execute(
        select(StudentProfile).where(StudentProfile.user_id == current_user.id)
    ).scalar_one_or_none()

    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student profile not found for authenticated user",
        )

    readiness = student.readiness_score
    if readiness is None and current_user.id:
        try:
            readiness_data = StudentProgressService.calculate_readiness_score(db, current_user.id)
            readiness = readiness_data.get("readiness_score", 0)
        except Exception:
            readiness = 0

    return {
        "id": str(current_user.id),
        "name": student.full_name or (current_user.email.split("@")[0] if current_user.email else "Student"),
        "email": current_user.email,
        "college": student.college or "",
        "department": student.department or "",
        "graduationYear": student.graduation_year,
        "cgpa": float(student.cgpa) if student.cgpa is not None else None,
        "readinessScore": readiness if readiness is not None else 0,
        "targetRole": student.target_role or "",
        "admission_number": student.admission_number,
        "active_resume_id": str(student.active_resume_id) if student.active_resume_id else None,
        "resume_uploaded": bool(student.active_resume_id),
    }


@router.get("/skill-gap")
def get_skill_gap(
    target: Optional[str] = Query(None, description="Job ID (UUID) or target role name"),
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Dynamic skill-gap analysis comparing authenticated student's active resume with target JobDrive."""
    student = db.execute(
        select(StudentProfile).where(StudentProfile.user_id == current_user.id)
    ).scalar_one_or_none()

    # Resolve target JobDrive
    job = None
    if target:
        try:
            target_uuid = uuid.UUID(target)
            job = db.execute(select(JobDrive).where(JobDrive.id == target_uuid)).scalar_one_or_none()
        except (ValueError, TypeError):
            pass

        if not job:
            job = db.execute(
                select(JobDrive).where(JobDrive.title.ilike(f"%{target}%"))
            ).scalars().first()

        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Target job drive not found for identifier: {target}",
            )
    else:
        if student and student.target_role:
            job = db.execute(
                select(JobDrive).where(JobDrive.title.ilike(f"%{student.target_role}%"))
            ).scalars().first()
        if not job:
            job = db.execute(select(JobDrive)).scalars().first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No job requisitions available for skill gap evaluation.",
        )

    # Resolve active or latest parsed resume for the authenticated student
    resume = None
    if student and student.active_resume_id:
        resume = db.execute(
            select(Resume).where(
                Resume.id == student.active_resume_id,
                Resume.student_id == current_user.id,
            )
        ).scalar_one_or_none()

    if not resume:
        resume = db.execute(
            select(Resume)
            .where(Resume.student_id == current_user.id)
            .order_by(Resume.created_at.desc())
        ).scalars().first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No active resume found for student. Please upload a resume before running skill gap analysis.",
        )

    resume_skills_lower = {
        re.sub(r"\s+", " ", s.strip()).lower()
        for s in (resume.extracted_skills or [])
        if isinstance(s, (str, int)) and str(s).strip()
    }

    job_skills_raw = [s for s in (job.skills_required or []) if isinstance(s, str) and s.strip()]
    job_skills_seen = set()
    job_skills = []
    for s in job_skills_raw:
        norm = re.sub(r"\s+", " ", s.strip()).lower()
        if norm not in job_skills_seen:
            job_skills_seen.add(norm)
            job_skills.append(s.strip())

    total_skills = len(job_skills)

    matching_skills = []
    missing_skills = []
    matching_count = 0
    for s in job_skills:
        if re.sub(r"\s+", " ", s.strip()).lower() in resume_skills_lower:
            matching_count += 1
            matching_skills.append({
                "name": s,
                "status": "Verified",
                "proficiency": 90,
            })
        else:
            missing_skills.append(s)

    match_score = (matching_count / total_skills * 100.0) if total_skills > 0 else 100.0

    critical_keywords = {
        "python", "fastapi", "react", "docker", "system design", "sql", "postgresql", "data structures",
    }

    impact_per_skill = max(1, round(70.0 / max(1, total_skills)))

    gap_skills = []
    for skill in missing_skills:
        is_high = (skill.strip().lower() in critical_keywords) or (len(gap_skills) < 2)
        gap_skills.append({
            "name": skill,
            "priority": "High" if is_high else "Medium",
            "impact": f"+{impact_per_skill}%",
        })

    return {
        "target_role": job.title,
        "targetRole": job.title,
        "match_percentage": round(match_score),
        "overallMatchScore": round(match_score),
        "gap_skills": gap_skills,
        "gapSkills": gap_skills,
        "matching_skills": matching_skills,
        "matchingSkills": matching_skills,
        "strongSkills": matching_skills,
    }


@router.get("/roadmap", response_model=List[RoadmapPhaseRead])
def get_learning_roadmap(
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
) -> List[RoadmapPhaseRead]:
    """Retrieve full curriculum learning roadmap with optional student completion tracking."""
    student_id = student.user_id if student else None
    return StudentProgressService.get_roadmap(db, student_id=student_id)
