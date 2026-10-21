from typing import Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session
from app.api.deps import get_optional_current_student
from app.db.session import get_db
from app.models.matching import JobDrive, Resume, StudentProfile

router = APIRouter()

@router.get("/me")
def get_current_student(
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
):
    if not student:
        student = db.query(StudentProfile).first()

    if student:
        return {
            "id": student.id,
            "name": student.name,
            "email": student.email,
            "department": student.department or "Computer Science & Engineering",
            "cgpa": student.cgpa or 8.92,
            "readinessScore": 88,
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

@router.post("/resume-upload")
async def upload_resume(
    file: UploadFile = File(...),
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
):
    # Simulates semantic NER parsing pipeline and persists active resume
    extracted = ["React", "FastAPI", "Python", "Docker", "PostgreSQL", "Git"]
    if student:
        # Mark existing resumes inactive
        db.query(Resume).filter(Resume.student_id == student.id).update({"is_active": False})
        resume = Resume(
            student_id=student.id,
            filename=file.filename or "resume.pdf",
            is_active=True,
            extracted_skills=extracted,
            ats_score=94.0,
        )
        db.add(resume)
        db.commit()

    return {
        "filename": file.filename,
        "status": "parsed",
        "ats_score": 94,
        "extracted_skills": extracted,
        "cgpa": student.cgpa if student and student.cgpa else 8.92,
    }

@router.get("/skill-gap")
def get_skill_gap(
    target: Optional[str] = Query(None, description="Job ID or target role name"),
    student: Optional[StudentProfile] = Depends(get_optional_current_student),
    db: Session = Depends(get_db),
):
    """Dynamic skill-gap analysis comparing student's active resume with target JobDrive."""
    if not student:
        student = db.query(StudentProfile).first()
        if not student:
            # Seed default demo student if none exists
            student = StudentProfile(
                id="usr_101",
                name="Aarav Sharma",
                email="aarav.sharma@placera.edu",
                cgpa=8.92,
                department="Computer Science & Engineering",
                target_role="Full Stack AI Engineer",
            )
            db.add(student)
            db.commit()
            db.refresh(student)

    # Resolve target JobDrive
    if target:
        job = db.query(JobDrive).filter(JobDrive.id == target).first()
        if not job:
            job = db.query(JobDrive).filter(JobDrive.title.ilike(f"%{target}%")).first()
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Target job drive not found for identifier: {target}",
            )
    else:
        # Fallback only when no target is supplied
        job = None
        if student.target_role:
            job = db.query(JobDrive).filter(JobDrive.title.ilike(f"%{student.target_role}%")).first()
        if not job:
            job = db.query(JobDrive).first()

        if not job:
            # Seed a sample job drive if table is empty
            job = JobDrive(
                id="job_01",
                title="Software Development Engineer - I",
                company="NexusCloud Technologies",
                min_cgpa=7.5,
                skills_required=["React", "FastAPI", "Python", "PostgreSQL", "Docker", "System Design"],
                description="Build scalable microservices and real-time dashboard interfaces.",
                status="Active",
            )
            db.add(job)
            db.commit()
            db.refresh(job)

    # Resolve active resume
    active_resume = next((r for r in student.resumes if r.is_active), None)
    if not active_resume:
        active_resume = (
            db.query(Resume)
            .filter(Resume.student_id == student.id, Resume.is_active == True)
            .first()
        )

    if not active_resume:
        # Auto-link an active resume for default student
        active_resume = Resume(
            student_id=student.id,
            filename="Aarav_Sharma_Resume_2026.pdf",
            is_active=True,
            extracted_skills=["React", "FastAPI", "Python", "PostgreSQL", "Git"],
            ats_score=92.0,
        )
        db.add(active_resume)
        db.commit()
        db.refresh(active_resume)

    resume_skills_lower = {
        s.strip().lower()
        for s in (active_resume.extracted_skills or [])
        if isinstance(s, str)
    }

    job_skills = [s for s in (job.skills_required or []) if isinstance(s, str)]
    total_skills = len(job_skills)

    missing_skills = []
    matching_count = 0
    for s in job_skills:
        if s.strip().lower() in resume_skills_lower:
            matching_count += 1
        else:
            missing_skills.append(s)

    match_score = (matching_count / total_skills * 100.0) if total_skills > 0 else 100.0

    # Critical core skill keywords prioritized as High
    critical_keywords = {"python", "fastapi", "react", "docker", "system design", "sql", "postgresql", "data structures"}

    # Calculate impact: each skill in skills_score (70% weight) represents 70 / total_skills %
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

@router.get("/roadmap")
def get_learning_roadmap():
    return {
        "phases_count": 4,
        "active_phase": "Phase 1: Containerization & Microservices",
        "estimated_completion_weeks": 8,
    }
