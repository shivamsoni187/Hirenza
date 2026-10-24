"""Job drive API endpoints for placement officers and student exploration."""

from typing import List, Optional
import uuid
from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import get_current_user, require_placement_officer
from app.modules.jobs.schemas import (
    CompanyLogoUploadResponse,
    JDExtractResponse,
    JobDriveCreate,
    JobDriveRead,
    JobDriveUpdate,
    JobStatusUpdate,
)
from app.modules.jobs.service import JobService
from app.modules.users.models import User

router = APIRouter(prefix="/jobs", tags=["Jobs & Drives"])


@router.get("/status")
def jobs_status():
    """Module health and readiness status probe."""
    return {"module": "jobs", "status": "active"}


@router.post(
    "",
    response_model=JobDriveRead,
    status_code=status.HTTP_201_CREATED,
    include_in_schema=False,
)
@router.post(
    "/",
    response_model=JobDriveRead,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new campus placement drive",
    description="Allows a placement officer to post a new recruitment drive with criteria, skills, and deadline.",
)
def create_job(
    payload: JobDriveCreate,
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> JobDriveRead:
    """Provisions a new job drive."""
    job = JobService.create_job(db, current_user.id, payload)
    return JobDriveRead(
        id=job.id,
        created_by_officer_id=job.created_by_officer_id,
        title=job.title,
        company=job.company,
        company_logo_url=job.company_logo_url,
        company_logo_public_id=job.company_logo_public_id,
        location=job.location,
        employment_type=job.employment_type,
        category=job.category,
        salary_range=job.salary_range,
        min_cgpa=job.min_cgpa,
        deadline=job.deadline,
        skills_required=job.skills_required,
        description=job.description,
        status=job.status,
        applicants_count=0,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )


@router.post(
    "/upload-logo",
    response_model=CompanyLogoUploadResponse,
    status_code=status.HTTP_200_OK,
    summary="Upload company logo to Cloudinary",
    description="Validates image file up to 2MB (PNG, JPG, WebP, SVG), uploads to Cloudinary, and returns public URL.",
)
async def upload_company_logo(
    file: UploadFile = File(...),
    old_public_id: Optional[str] = Query(None, description="Previous Cloudinary public ID to clean up"),
    current_user: User = Depends(require_placement_officer),
) -> CompanyLogoUploadResponse:
    """Uploads a company logo image to Cloudinary (officer-only)."""
    content = await file.read()
    result = JobService.validate_and_upload_company_logo(
        file_bytes=content,
        filename=file.filename or "logo.png",
        officer_id=current_user.id,
        old_public_id=old_public_id,
    )
    return CompanyLogoUploadResponse(
        url=result["secure_url"],
        public_id=result["public_id"],
        bytes=result["bytes"],
        format=result["format"],
    )


@router.get(
    "",
    response_model=List[JobDriveRead],
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
@router.get(
    "/",
    response_model=List[JobDriveRead],
    status_code=status.HTTP_200_OK,
    summary="List campus job drives",
    description="Returns recruitment drives with applicant counts. Enforces role visibility (students see ACTIVE only).",
)
def list_jobs(
    category: Optional[str] = Query(None, description="Filter by category (e.g. Software Development)"),
    status: Optional[str] = Query(None, description="Filter by status (officers only)"),
    search: Optional[str] = Query(None, description="Search by title or company name"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> List[JobDriveRead]:
    """Retrieves all eligible job drives."""
    jobs_with_counts = JobService.list_jobs(
        db,
        current_user,
        category=category,
        status_filter=status,
        search=search,
    )
    return [
        JobDriveRead(
            id=job.id,
            created_by_officer_id=job.created_by_officer_id,
            title=job.title,
            company=job.company,
            company_logo_url=job.company_logo_url,
            company_logo_public_id=job.company_logo_public_id,
            location=job.location,
            employment_type=job.employment_type,
            category=job.category,
            salary_range=job.salary_range,
            min_cgpa=job.min_cgpa,
            deadline=job.deadline,
            skills_required=job.skills_required,
            description=job.description,
            status=job.status,
            applicants_count=cnt,
            created_at=job.created_at,
            updated_at=job.updated_at,
        )
        for job, cnt in jobs_with_counts
    ]


@router.get(
    "/{job_id}",
    response_model=JobDriveRead,
    status_code=status.HTTP_200_OK,
    summary="Get single job drive details",
    description="Retrieves a specific job drive by UUID with eligibility requirements and applicant count.",
)
def get_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> JobDriveRead:
    """Retrieves a single drive."""
    job, cnt = JobService.get_job_by_id(db, job_id, current_user)
    return JobDriveRead(
        id=job.id,
        created_by_officer_id=job.created_by_officer_id,
        title=job.title,
        company=job.company,
        company_logo_url=job.company_logo_url,
        company_logo_public_id=job.company_logo_public_id,
        location=job.location,
        employment_type=job.employment_type,
        category=job.category,
        salary_range=job.salary_range,
        min_cgpa=job.min_cgpa,
        deadline=job.deadline,
        skills_required=job.skills_required,
        description=job.description,
        status=job.status,
        applicants_count=cnt,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )


@router.put(
    "/{job_id}",
    response_model=JobDriveRead,
    status_code=status.HTTP_200_OK,
    summary="Update job drive details",
    description="Allows a placement officer to update drive specifications.",
)
def update_job(
    job_id: uuid.UUID,
    payload: JobDriveUpdate,
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> JobDriveRead:
    """Updates an existing job drive."""
    job = JobService.update_job(db, job_id, payload)
    _, cnt = JobService.get_job_by_id(db, job_id, current_user)
    return JobDriveRead(
        id=job.id,
        created_by_officer_id=job.created_by_officer_id,
        title=job.title,
        company=job.company,
        company_logo_url=job.company_logo_url,
        company_logo_public_id=job.company_logo_public_id,
        location=job.location,
        employment_type=job.employment_type,
        category=job.category,
        salary_range=job.salary_range,
        min_cgpa=job.min_cgpa,
        deadline=job.deadline,
        skills_required=job.skills_required,
        description=job.description,
        status=job.status,
        applicants_count=cnt,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )


@router.patch(
    "/{job_id}/status",
    response_model=JobDriveRead,
    status_code=status.HTTP_200_OK,
    summary="Update job drive status",
    description="Allows a placement officer to change drive lifecycle status (e.g. ACTIVE -> CLOSED).",
)
def update_job_status(
    job_id: uuid.UUID,
    payload: JobStatusUpdate,
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> JobDriveRead:
    """Updates job drive status."""
    job = JobService.update_job_status(db, job_id, payload.status)
    _, cnt = JobService.get_job_by_id(db, job_id, current_user)
    return JobDriveRead(
        id=job.id,
        created_by_officer_id=job.created_by_officer_id,
        title=job.title,
        company=job.company,
        company_logo_url=job.company_logo_url,
        company_logo_public_id=job.company_logo_public_id,
        location=job.location,
        employment_type=job.employment_type,
        category=job.category,
        salary_range=job.salary_range,
        min_cgpa=job.min_cgpa,
        deadline=job.deadline,
        skills_required=job.skills_required,
        description=job.description,
        status=job.status,
        applicants_count=cnt,
        created_at=job.created_at,
        updated_at=job.updated_at,
    )


@router.post(
    "/extract-jd",
    response_model=JDExtractResponse,
    status_code=status.HTTP_200_OK,
    summary="Extract text and skills from Job Description PDF",
    description="Utility for placement officers to auto-populate drive requirements by uploading a JD PDF.",
)
async def extract_jd(
    file: UploadFile = File(...),
    current_user: User = Depends(require_placement_officer),
) -> JDExtractResponse:
    """Parses an uploaded JD PDF and returns suggested fields."""
    content = await file.read()
    extracted = JobService.extract_jd_from_pdf(content)
    return JDExtractResponse(**extracted)
