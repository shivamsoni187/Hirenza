"""Student profile, resume, and skill-gap endpoints."""

import re
import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_optional_current_student
from app.db.session import get_db
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.student_progress.schemas import RoadmapPhaseRead
from app.modules.student_progress.service import StudentProgressService
from app.modules.users.models import StudentProfile, User

router = APIRouter()


@router.get("/me")
def get_current_student_profile(
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
):
    """Retrieve current student profile information."""
    if not student:
        student = db.query(StudentProfile).first()

    if student and student.user:
        return {
            "id": str(student.user.id),
            "name": student.full_name,
            "email": student.user.email,
            "department": student.department or "Computer Science & Engineering",
            "cgpa": float(student.cgpa) if student.cgpa else 8.92,
            "readinessScore": student.readiness_score or 88,
            "targetRole": student.target_role or "Full Stack AI Engineer",
        }

    return {
        "id": "usr_101",
        "name": "Aarav Sharma",
        "email": "aarav.sharma@placera.edu",
        "department": "Computer Science & Engineering",
        "cgpa": 8.92,
        "readinessScore": 88,
        "targetRole": "Full Stack AI Engineer",
    }


@router.get("/skill-gap")
def get_skill_gap(
    target: Optional[str] = Query(None, description="Job ID (UUID) or target role name"),
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
):
    """Dynamic skill-gap analysis comparing student's active resume with target JobDrive."""
    if not student:
        student = db.query(StudentProfile).first()
        if not student:
            demo_user = User(
                id=uuid.uuid4(),
                email="aarav.sharma@placera.edu",
                hashed_password="hashed_pw_demo",
                role="student",
                is_active=True,
            )
            db.add(demo_user)
            db.commit()
            db.refresh(demo_user)

            student = StudentProfile(
                user_id=demo_user.id,
                full_name="Aarav Sharma",
                college="Placera University",
                department="Computer Science & Engineering",
                graduation_year=2026,
                cgpa=8.92,
                target_role="Full Stack AI Engineer",
                readiness_score=88,
            )
            db.add(student)
            db.commit()
            db.refresh(student)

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
        if student.target_role:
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

    # Resolve latest parsed resume
    resume = db.execute(
        select(Resume)
        .where(Resume.student_id == student.user_id)
        .order_by(Resume.created_at.desc())
    ).scalars().first()

    if not resume:
        # Check if any resume exists across DB or create default sample resume
        resume = Resume(
            id=uuid.uuid4(),
            student_id=student.user_id,
            file_name="Aarav_Sharma_Resume_2026.pdf",
            storage_key=f"resumes/{uuid.uuid4()}.pdf",
            file_size_bytes=2048,
            mime_type="application/pdf",
            parse_status="PARSED",
            extracted_skills=["React", "FastAPI", "Python", "PostgreSQL", "Git"],
            detected_cgpa=student.cgpa,
        )
        db.add(resume)
        db.commit()
        db.refresh(resume)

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

    missing_skills = []
    matching_count = 0
    for s in job_skills:
        if re.sub(r"\s+", " ", s.strip()).lower() in resume_skills_lower:
            matching_count += 1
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
    }


@router.get("/roadmap", response_model=List[RoadmapPhaseRead])
def get_learning_roadmap(
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
) -> List[RoadmapPhaseRead]:
    """Retrieve full curriculum learning roadmap with optional student completion tracking."""
    student_id = student.user_id if student else None
    return StudentProgressService.get_roadmap(db, student_id=student_id)
