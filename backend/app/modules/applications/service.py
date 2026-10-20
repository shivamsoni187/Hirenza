"""Application service handling student job drive applications and retrieval."""

from datetime import date, datetime, timezone
from decimal import Decimal
from typing import List, Optional
import uuid

from fastapi import HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.modules.applications.models import Application
from app.modules.applications.schemas import ApplicationCreate, ApplicationRead
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.users.models import StudentProfile, User


class ApplicationService:
    """Business logic for job applications, ownership checks, and status tracking."""

    @staticmethod
    def apply_to_job(
        db: Session,
        student_user: User,
        payload: ApplicationCreate,
    ) -> ApplicationRead:
        """Submits an application for the authenticated student to an active campus drive."""
        # 1. Verify job drive exists
        job = db.query(JobDrive).filter(JobDrive.id == payload.job_id).first()
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Campus placement drive '{payload.job_id}' not found.",
            )

        # 2. Verify drive is open for applications
        if job.status.upper() != "ACTIVE":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Campus drive '{job.title}' is currently {job.status.lower()} and not accepting applications.",
            )

        # 3. Check deadline
        now_date = datetime.now(timezone.utc).date()
        if job.deadline and job.deadline < now_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Application deadline for drive '{job.title}' passed on {job.deadline}.",
            )

        # 4. Check for duplicate application
        existing_app = (
            db.query(Application)
            .filter(
                Application.job_id == job.id,
                Application.student_id == student_user.id,
            )
            .first()
        )
        if existing_app:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="You have already submitted an application for this campus placement drive.",
            )

        # 5. Determine resume to use
        profile = (
            db.query(StudentProfile)
            .filter(StudentProfile.user_id == student_user.id)
            .first()
        )

        selected_resume_id: Optional[uuid.UUID] = payload.resume_id
        if selected_resume_id:
            resume = (
                db.query(Resume)
                .filter(
                    Resume.id == selected_resume_id,
                    Resume.student_id == student_user.id,
                )
                .first()
            )
            if not resume:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Specified resume was not found or does not belong to your account.",
                )
        else:
            # Fall back to student's active resume
            if profile and profile.active_resume_id:
                selected_resume_id = profile.active_resume_id
                resume = db.query(Resume).filter(Resume.id == selected_resume_id).first()
            else:
                # Find most recently uploaded resume
                resume = (
                    db.query(Resume)
                    .filter(Resume.student_id == student_user.id)
                    .order_by(Resume.created_at.desc())
                    .first()
                )
                if not resume:
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail="No resume found on profile. Please upload a resume before applying to campus drives.",
                    )
                selected_resume_id = resume.id

        # 6. Snapshot score
        score_snapshot: Optional[Decimal] = None
        if profile and profile.readiness_score is not None:
            score_snapshot = Decimal(str(profile.readiness_score))
        elif resume and resume.ats_score is not None:
            score_snapshot = Decimal(str(resume.ats_score))

        # 7. Persist application
        application = Application(
            job_id=job.id,
            student_id=student_user.id,
            resume_id=selected_resume_id,
            status="APPLIED",
            match_score_snapshot=score_snapshot,
        )
        db.add(application)
        db.commit()
        db.refresh(application)

        return ApplicationService._to_application_read(application, job=job, student=student_user, profile=profile, resume=resume)

    @staticmethod
    def get_my_applications(
        db: Session,
        student_user: User,
    ) -> List[ApplicationRead]:
        """Retrieves all applications submitted by the current authenticated student."""
        apps = (
            db.query(Application)
            .options(
                joinedload(Application.job_drive),
                joinedload(Application.resume),
                joinedload(Application.student).joinedload(User.student_profile),
            )
            .filter(Application.student_id == student_user.id)
            .order_by(Application.applied_at.desc())
            .all()
        )

        results: List[ApplicationRead] = []
        for app in apps:
            profile = app.student.student_profile if app.student else None
            results.append(
                ApplicationService._to_application_read(
                    app,
                    job=app.job_drive,
                    student=app.student,
                    profile=profile,
                    resume=app.resume,
                )
            )
        return results

    @staticmethod
    def get_application_by_id(
        db: Session,
        application_id: uuid.UUID,
        current_user: User,
    ) -> ApplicationRead:
        """Retrieves single application with ownership and role enforcement."""
        app = (
            db.query(Application)
            .options(
                joinedload(Application.job_drive),
                joinedload(Application.resume),
                joinedload(Application.student).joinedload(User.student_profile),
            )
            .filter(Application.id == application_id)
            .first()
        )
        if not app:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Application not found.",
            )

        # Enforce student access control (students can only inspect their own applications)
        if current_user.role == "student" and app.student_id != current_user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to view this application.",
            )

        profile = app.student.student_profile if app.student else None
        return ApplicationService._to_application_read(
            app,
            job=app.job_drive,
            student=app.student,
            profile=profile,
            resume=app.resume,
        )

    @staticmethod
    def get_job_applications(
        db: Session,
        job_id: uuid.UUID,
    ) -> List[ApplicationRead]:
        """Retrieves all student applications for a given job drive (Placement Officer view)."""
        job = db.query(JobDrive).filter(JobDrive.id == job_id).first()
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Job drive '{job_id}' not found.",
            )

        apps = (
            db.query(Application)
            .options(
                joinedload(Application.job_drive),
                joinedload(Application.resume),
                joinedload(Application.student).joinedload(User.student_profile),
            )
            .filter(Application.job_id == job_id)
            .order_by(Application.applied_at.desc())
            .all()
        )

        results: List[ApplicationRead] = []
        for app in apps:
            profile = app.student.student_profile if app.student else None
            results.append(
                ApplicationService._to_application_read(
                    app,
                    job=app.job_drive,
                    student=app.student,
                    profile=profile,
                    resume=app.resume,
                )
            )
        return results

    @staticmethod
    def _to_application_read(
        app: Application,
        job: Optional[JobDrive] = None,
        student: Optional[User] = None,
        profile: Optional[StudentProfile] = None,
        resume: Optional[Resume] = None,
    ) -> ApplicationRead:
        """Helper to build denormalized ApplicationRead schema."""
        return ApplicationRead(
            id=app.id,
            job_id=app.job_id,
            student_id=app.student_id,
            resume_id=app.resume_id,
            status=app.status,
            match_score_snapshot=app.match_score_snapshot,
            applied_at=app.applied_at,
            updated_at=app.updated_at,
            job_title=job.title if job else None,
            company=job.company if job else None,
            location=job.location if job else None,
            salary_range=job.salary_range if job else None,
            student_name=profile.full_name if profile else None,
            student_email=student.email if student else None,
            student_department=profile.department if profile else None,
            student_cgpa=profile.cgpa if profile else None,
            resume_file_name=resume.file_name if resume else None,
        )
