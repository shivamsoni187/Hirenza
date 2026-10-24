"""Job drive domain service handling recruitment drives, requirements, and status."""

import io
import re
from typing import Any, Dict, List, Optional, Tuple
import uuid
from fastapi import HTTPException, status
import pypdf
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.modules.applications.models import Application
from app.modules.jobs.models import JobDrive
from app.modules.jobs.schemas import JobDriveCreate, JobDriveUpdate
from app.core.cloudinary import CloudinaryService
from app.modules.notifications.service import NotificationService
from app.modules.resumes.service import PLACEMENT_SKILLS_TAXONOMY
from app.modules.users.models import User


class JobService:
    """Service layer managing campus placement job drives and requirements."""

    @staticmethod
    def create_job(db: Session, officer_id: uuid.UUID, payload: JobDriveCreate) -> JobDrive:
        """Provisions a new job drive in PostgreSQL created by a placement officer."""
        # Clean and deduplicate skill tags
        cleaned_skills = []
        seen = set()
        for s in payload.skills_required:
            stripped = s.strip()
            if stripped and stripped.lower() not in seen:
                cleaned_skills.append(stripped)
                seen.add(stripped.lower())

        job = JobDrive(
            id=uuid.uuid4(),
            created_by_officer_id=officer_id,
            title=payload.title.strip(),
            company=payload.company.strip(),
            company_logo_url=payload.company_logo_url,
            company_logo_public_id=payload.company_logo_public_id,
            location=payload.location.strip(),
            employment_type=payload.employment_type.strip(),
            category=payload.category.strip(),
            salary_range=payload.salary_range.strip(),
            min_cgpa=payload.min_cgpa,
            deadline=payload.deadline,
            skills_required=cleaned_skills,
            description=payload.description.strip(),
            status="ACTIVE",
        )
        db.add(job)
        db.flush()

        # Notify active registered students about the new campus drive
        active_student_ids = db.execute(
            select(User.id).where(User.role == "student", User.is_active == True)  # noqa: E712
        ).scalars().all()
        for sid in active_student_ids[:100]:
            NotificationService.create_notification(
                db=db,
                user_id=sid,
                type="JOB_DRIVE_ANNOUNCED",
                title=f"Campus Drive: {job.title} at {job.company}",
                message=f"{job.company} has announced a new recruitment drive for {job.title}. Check criteria and apply!",
                link="/jobs",
                commit=False,
            )

        db.commit()
        db.refresh(job)
        return job

    @staticmethod
    def list_jobs(
        db: Session,
        current_user: User,
        category: Optional[str] = None,
        status_filter: Optional[str] = None,
        search: Optional[str] = None,
    ) -> List[Tuple[JobDrive, int]]:
        """Retrieves job drives with applicant count, enforcing role-based visibility.

        - Students: see ACTIVE and REVIEWING drives only.
        - Placement officers: see all drives (or filtered by status).
        """
        # Subquery for applicant counts
        app_counts = (
            select(
                Application.job_id,
                func.count(Application.id).label("cnt"),
            )
            .group_by(Application.job_id)
            .subquery()
        )

        query = (
            select(
                JobDrive,
                func.coalesce(app_counts.c.cnt, 0).label("applicants_count"),
            )
            .outerjoin(app_counts, JobDrive.id == app_counts.c.job_id)
            .order_by(desc(JobDrive.created_at))
        )

        # Enforce role visibility
        if current_user.role == "student":
            query = query.where(JobDrive.status.in_(["ACTIVE", "REVIEWING"]))
        elif status_filter and status_filter.upper() != "ALL":
            query = query.where(JobDrive.status == status_filter.upper())

        # Category filter
        if category and category.strip().lower() != "all":
            query = query.where(func.lower(JobDrive.category) == category.strip().lower())

        # Search filter by title or company
        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            query = query.where(
                func.lower(JobDrive.title).like(term) | func.lower(JobDrive.company).like(term)
            )

        results = db.execute(query).all()
        return [(row[0], int(row[1])) for row in results]

    @staticmethod
    def get_job_by_id(db: Session, job_id: uuid.UUID, current_user: User) -> Tuple[JobDrive, int]:
        """Retrieves a single job drive and its applicant count."""
        app_counts = (
            select(
                Application.job_id,
                func.count(Application.id).label("cnt"),
            )
            .where(Application.job_id == job_id)
            .group_by(Application.job_id)
            .subquery()
        )

        query = (
            select(
                JobDrive,
                func.coalesce(app_counts.c.cnt, 0).label("applicants_count"),
            )
            .outerjoin(app_counts, JobDrive.id == app_counts.c.job_id)
            .where(JobDrive.id == job_id)
        )

        row = db.execute(query).first()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job drive not found.",
            )

        job, count = row[0], int(row[1])

        # Students cannot view DRAFT drives
        if current_user.role == "student" and job.status == "DRAFT":
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job drive not found.",
            )

        return job, count

    @staticmethod
    def update_job(
        db: Session,
        job_id: uuid.UUID,
        payload: JobDriveUpdate,
    ) -> JobDrive:
        """Updates attributes of an existing job drive."""
        job = db.execute(select(JobDrive).where(JobDrive.id == job_id)).scalar_one_or_none()
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job drive not found.",
            )

        update_data = payload.model_dump(exclude_unset=True)
        # Check if replacing company logo, and clean up previous Cloudinary asset
        if "company_logo_public_id" in update_data:
            old_pub_id = job.company_logo_public_id
            new_pub_id = update_data["company_logo_public_id"]
            if old_pub_id and old_pub_id != new_pub_id and CloudinaryService.is_configured():
                CloudinaryService.delete_asset(old_pub_id, resource_type="image", delivery_type="upload")

        for key, value in update_data.items():
            if key == "skills_required" and isinstance(value, list):
                # Clean skills list
                cleaned = [s.strip() for s in value if s and s.strip()]
                setattr(job, key, cleaned)
            elif hasattr(job, key):
                setattr(job, key, value)

        db.commit()
        db.refresh(job)
        return job

    @staticmethod
    def validate_and_upload_company_logo(
        file_bytes: bytes,
        filename: str,
        officer_id: uuid.UUID,
        old_public_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Validates company logo image bytes, MIME type, and size, then uploads to Cloudinary."""
        if len(file_bytes) > 2 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Company logo must not exceed 2MB in file size.",
            )

        ext = filename.lower().split(".")[-1] if "." in filename else ""
        if ext not in ["png", "jpg", "jpeg", "webp", "svg"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid image format. Supported formats: PNG, JPG, JPEG, WebP, SVG.",
            )

        is_valid = False
        if ext == "png" and file_bytes.startswith(b"\x89PNG\r\n\x1a\n"):
            is_valid = True
        elif ext in ["jpg", "jpeg"] and file_bytes.startswith(b"\xff\xd8\xff"):
            is_valid = True
        elif ext == "webp" and b"WEBP" in file_bytes[:16]:
            is_valid = True
        elif ext == "svg" and b"<svg" in file_bytes[:512].lower():
            is_valid = True

        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="File content does not match declared image format.",
            )

        res = CloudinaryService.upload_company_logo(
            file_bytes=file_bytes,
            filename=filename,
            officer_id=officer_id,
        )

        if old_public_id and old_public_id != res.get("public_id"):
            CloudinaryService.delete_asset(old_public_id, resource_type="image", delivery_type="upload")

        return res

    @staticmethod
    def update_job_status(db: Session, job_id: uuid.UUID, new_status: str) -> JobDrive:
        """Updates the lifecycle status of a job drive (e.g. ACTIVE -> CLOSED)."""
        job = db.execute(select(JobDrive).where(JobDrive.id == job_id)).scalar_one_or_none()
        if not job:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Job drive not found.",
            )

        canonical_status = new_status.upper().strip()
        if canonical_status not in ["DRAFT", "ACTIVE", "REVIEWING", "CLOSED"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid status: {new_status}. Allowed: DRAFT, ACTIVE, REVIEWING, CLOSED.",
            )

        job.status = canonical_status
        db.commit()
        db.refresh(job)
        return job

    @staticmethod
    def extract_jd_from_pdf(file_bytes: bytes) -> Dict[str, Any]:
        """Extracts text and detects requirements from an uploaded Job Description PDF."""
        if len(file_bytes) > 5 * 1024 * 1024:
            raise HTTPException(
                status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                detail="Job description file exceeds 5 MB limit.",
            )
        if not file_bytes.startswith(b"%PDF"):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only valid PDF job descriptions are supported.",
            )

        try:
            reader = pypdf.PdfReader(io.BytesIO(file_bytes))
            text = "\n".join([page.extract_text() or "" for page in reader.pages]).strip()
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Unable to read PDF contents: {str(exc)}",
            )

        # Detect skills
        found_skills = []
        for skill in PLACEMENT_SKILLS_TAXONOMY:
            pattern = r"(?<!\w)" + re.escape(skill) + r"(?!\w)"
            if re.search(pattern, text, re.IGNORECASE):
                found_skills.append(skill)

        # Extract title heuristic
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        suggested_title = lines[0][:150] if lines else "Software Engineer"
        suggested_company = lines[1][:100] if len(lines) > 1 else None

        # Summary heuristic
        summary = " ".join(lines[:4])[:400] if lines else None

        return {
            "suggested_title": suggested_title,
            "suggested_company": suggested_company,
            "suggested_skills": found_skills[:12],
            "extracted_summary": summary,
        }
