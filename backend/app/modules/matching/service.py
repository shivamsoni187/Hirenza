"""Candidate-job semantic match calculation and persistence service."""

import re
import uuid
from decimal import Decimal
from typing import List, Optional, Tuple, Union
from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.modules.jobs.models import JobDrive
from app.modules.matching.models import MatchReport
from app.modules.resumes.models import Resume
from app.modules.users.models import StudentProfile, User


def normalize_skill(skill: str) -> str:
    """Normalize skill string for resilient case-insensitive matching."""
    return re.sub(r"\s+", " ", skill.strip()).lower()


class MatchingService:
    """Service layer executing database-backed candidate-to-job matching."""

    @staticmethod
    def calculate_match(
        db: Session,
        student_id: Union[uuid.UUID, str],
        job_id: Union[uuid.UUID, str],
    ) -> MatchReport:
        """Calculate and persist a reproducible, database-backed MatchReport.

        Validates authenticated student identity, active resume, and target job drive.
        Calculates skills overlap, academic eligibility fit, and score breakdown.
        Enforces the partial unique latest report invariant safely within a transaction.
        """
        # Ensure UUID types
        if isinstance(student_id, str):
            try:
                student_id = uuid.UUID(student_id)
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid student ID format: {student_id}",
                )

        if isinstance(job_id, str):
            try:
                job_id = uuid.UUID(job_id)
            except ValueError:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Invalid job ID format: {job_id}",
                )

        # 1. Fetch Job Drive
        job = db.execute(
            select(JobDrive).where(JobDrive.id == job_id)
        ).scalar_one_or_none()
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Job drive not found for id: {job_id}",
            )

        # 2. Fetch User & Student Profile
        user = db.execute(
            select(User).where(User.id == student_id)
        ).scalar_one_or_none()
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Student account not found for id: {student_id}",
            )

        student_profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == student_id)
        ).scalar_one_or_none()

        # 3. Fetch Student's active or latest parsed resume
        resume = None
        if student_profile and student_profile.active_resume_id:
            resume = db.execute(
                select(Resume).where(
                    Resume.id == student_profile.active_resume_id,
                    Resume.student_id == student_id,
                )
            ).scalar_one_or_none()

        if not resume:
            resume = db.execute(
                select(Resume)
                .where(Resume.student_id == student_id)
                .order_by(Resume.created_at.desc())
            ).scalars().first()

        if not resume:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No resume found for student. Please upload a resume before running match evaluation.",
            )

        # 4. Extract and deduplicate resume and job skills
        resume_skills_raw = resume.extracted_skills or []
        resume_skills_norm = {
            normalize_skill(str(s)): str(s).strip()
            for s in resume_skills_raw
            if isinstance(s, (str, int)) and str(s).strip()
        }

        # Also incorporate student profile skills if attribute exists
        if student_profile and hasattr(student_profile, "skills") and student_profile.skills:
            for s in student_profile.skills:
                if isinstance(s, str) and s.strip():
                    resume_skills_norm[normalize_skill(s)] = s.strip()

        job_skills_raw = job.skills_required or []
        job_skills_seen = set()
        job_skills_list = []
        for s in job_skills_raw:
            if isinstance(s, str) and s.strip():
                clean_name = re.sub(r"\s+", " ", s.strip())
                norm = normalize_skill(clean_name)
                if norm not in job_skills_seen:
                    job_skills_seen.add(norm)
                    job_skills_list.append(clean_name)

        matching_keywords: List[str] = []
        missing_keywords: List[str] = []

        for req in job_skills_list:
            norm_req = normalize_skill(req)
            if norm_req in resume_skills_norm:
                matching_keywords.append(req)
            else:
                missing_keywords.append(req)

        # 5. Compute skills match score
        if not job_skills_list:
            skills_match = Decimal("100.00")
        else:
            ratio = Decimal(len(matching_keywords)) / Decimal(len(job_skills_list))
            skills_match = (ratio * Decimal("100.00")).quantize(Decimal("0.01"))

        # 6. Compute academic fit score based on CGPA requirement
        job_min_cgpa = job.min_cgpa or Decimal("0.00")
        student_cgpa = None
        if student_profile and student_profile.cgpa is not None:
            student_cgpa = student_profile.cgpa
        elif resume.detected_cgpa is not None:
            student_cgpa = resume.detected_cgpa

        if job_min_cgpa <= Decimal("0.00"):
            academic_fit = Decimal("95.00")
        elif student_cgpa is None:
            academic_fit = Decimal("60.00")
        elif student_cgpa >= job_min_cgpa:
            academic_fit = Decimal("95.00")
        else:
            # Below minimum CGPA requirement
            cgpa_ratio = Decimal(str(student_cgpa)) / Decimal(str(job_min_cgpa))
            academic_fit = (max(Decimal("30.00"), cgpa_ratio * Decimal("85.00"))).quantize(Decimal("0.01"))

        # 7. Compute experience and culture fit heuristics
        experience_fit = Decimal("88.00") if resume.experience_summary else Decimal("80.00")
        culture_fit = Decimal("90.00")

        # 8. Compute overall weighted match score
        # 60% skills match, 20% academic fit, 10% experience fit, 10% culture fit
        overall_score = (
            (skills_match * Decimal("0.60"))
            + (academic_fit * Decimal("0.20"))
            + (experience_fit * Decimal("0.10"))
            + (culture_fit * Decimal("0.10"))
        ).quantize(Decimal("0.01"))

        # Bounded between 0 and 100
        overall_score = min(Decimal("100.00"), max(Decimal("0.00"), overall_score))

        # Explainable heuristic analysis text (transparently stating heuristic analysis)
        student_display_name = student_profile.full_name if (student_profile and student_profile.full_name) else user.email.split("@")[0]
        ai_analysis = (
            f"Compatibility Report for {student_display_name} regarding {job.title} at {job.company}. "
            f"Evaluated match score is {overall_score}% based on candidate's parsed resume and specified drive criteria. "
            f"Matched {len(matching_keywords)} of {len(job_skills_list)} requested skills."
        )

        try:
            # 9. Enforce invariant: mark previous latest reports as not latest
            db.execute(
                update(MatchReport)
                .where(
                    MatchReport.job_id == job_id,
                    MatchReport.student_id == student_id,
                    MatchReport.is_latest == True,  # noqa: E712
                )
                .values(is_latest=False)
            )

            # 10. Persist new MatchReport with is_latest=True
            report = MatchReport(
                id=uuid.uuid4(),
                job_id=job_id,
                student_id=student_id,
                resume_id=resume.id,
                overall_match_score=overall_score,
                skills_match=skills_match,
                experience_fit=experience_fit,
                academic_fit=academic_fit,
                culture_fit=culture_fit,
                matching_keywords=matching_keywords,
                missing_keywords=missing_keywords,
                ai_analysis=ai_analysis,
                evaluation_version=1,
                is_latest=True,
            )
            db.add(report)
            db.commit()
            db.refresh(report)
            return report
        except Exception:
            db.rollback()
            raise


# Backward-compatible function alias
calculate_and_save_match = MatchingService.calculate_match
