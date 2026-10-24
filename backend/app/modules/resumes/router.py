"""Resume management and parsing API endpoints."""

from typing import List
import uuid
from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from fastapi.responses import FileResponse, RedirectResponse
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import get_current_user, require_student
from app.modules.resumes.schemas import ResumeDownloadResponse, ResumeRead, ResumeUploadResponse
from app.modules.resumes.service import ResumeService
from app.modules.users.models import User

router = APIRouter(prefix="/resumes", tags=["Resumes"])


@router.get("/status")
def resumes_status():
    """Module health and readiness status probe."""
    return {"module": "resumes", "status": "placeholder"}


@router.post(
    "/upload",
    response_model=ResumeUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload and parse student resume",
    description="Validates PDF/DOCX file up to 5MB, uploads to Cloudinary authenticated vault, extracts text, detects technical skills, and persists metadata.",
)
async def upload_resume(
    file: UploadFile = File(...),
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> ResumeUploadResponse:
    """Uploads, validates, parses, and activates a student resume."""
    resume = await ResumeService.process_and_save_resume(db, current_user, file)
    read_data = ResumeRead(
        id=resume.id,
        student_id=resume.student_id,
        file_name=resume.file_name,
        file_size_bytes=resume.file_size_bytes,
        mime_type=resume.mime_type,
        parse_status=resume.parse_status,
        ats_score=resume.ats_score,
        extracted_skills=resume.extracted_skills,
        detected_cgpa=resume.detected_cgpa,
        detected_education=resume.detected_education,
        experience_summary=resume.experience_summary,
        is_active_resume=True,
        created_at=resume.created_at,
        cloudinary_public_id=resume.cloudinary_public_id,
        cloudinary_url=resume.cloudinary_url,
    )
    return ResumeUploadResponse(
        message="Resume uploaded and parsed successfully.",
        resume=read_data,
    )


@router.get(
    "/my",
    response_model=List[ResumeRead],
    status_code=status.HTTP_200_OK,
    summary="List current student's resumes",
    description="Returns all resumes uploaded by the authenticated student.",
)
def get_my_resumes(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> List[ResumeRead]:
    """Retrieves all resumes belonging to the authenticated student."""
    annotated = ResumeService.get_resumes_for_student(db, current_user.id)
    return [
        ResumeRead(
            id=r.id,
            student_id=r.student_id,
            file_name=r.file_name,
            file_size_bytes=r.file_size_bytes,
            mime_type=r.mime_type,
            parse_status=r.parse_status,
            ats_score=r.ats_score,
            extracted_skills=r.extracted_skills,
            detected_cgpa=r.detected_cgpa,
            detected_education=r.detected_education,
            experience_summary=r.experience_summary,
            is_active_resume=is_active,
            created_at=r.created_at,
            cloudinary_public_id=r.cloudinary_public_id,
            cloudinary_url=r.cloudinary_url,
        )
        for r, is_active in annotated
    ]


@router.get(
    "/{resume_id}/download",
    status_code=status.HTTP_200_OK,
    summary="Download or generate secure access link for resume",
    description="Returns a time-limited signed Cloudinary download URL or streams file. Enforces ownership.",
)
def download_resume(
    resume_id: uuid.UUID,
    redirect: bool = Query(False, description="Redirect directly to signed download URL if true"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Provides secure authorization and download access for a resume document."""
    download_data = ResumeService.get_resume_download(db, resume_id, current_user)
    if download_data.get("is_cloud"):
        url = download_data["download_url"]
        if redirect:
            return RedirectResponse(url=url)
        return ResumeDownloadResponse(
            download_url=url,
            file_name=download_data["file_name"],
            expires_in_seconds=download_data["expires_in_seconds"],
        )
    return FileResponse(
        path=download_data["local_path"],
        filename=download_data["file_name"],
        media_type=download_data["mime_type"],
    )


@router.get(
    "/{resume_id}",
    response_model=ResumeRead,
    status_code=status.HTTP_200_OK,
    summary="Get resume details by ID",
    description="Returns metadata and extracted skills for a specific resume. Enforces ownership access control.",
)
def get_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ResumeRead:
    """Retrieves a single resume with ownership enforcement."""
    resume, is_active = ResumeService.get_resume_by_id(db, resume_id, current_user)
    return ResumeRead(
        id=resume.id,
        student_id=resume.student_id,
        file_name=resume.file_name,
        file_size_bytes=resume.file_size_bytes,
        mime_type=resume.mime_type,
        parse_status=resume.parse_status,
        ats_score=resume.ats_score,
        extracted_skills=resume.extracted_skills,
        detected_cgpa=resume.detected_cgpa,
        detected_education=resume.detected_education,
        experience_summary=resume.experience_summary,
        is_active_resume=is_active,
        created_at=resume.created_at,
        cloudinary_public_id=resume.cloudinary_public_id,
        cloudinary_url=resume.cloudinary_url,
    )


@router.post(
    "/{resume_id}/activate",
    response_model=ResumeRead,
    status_code=status.HTTP_200_OK,
    summary="Set active resume",
    description="Marks a specific resume as the student's active resume for job applications.",
)
def activate_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> ResumeRead:
    """Sets the designated resume as the student's active primary resume."""
    resume = ResumeService.set_active_resume(db, resume_id, current_user)
    return ResumeRead(
        id=resume.id,
        student_id=resume.student_id,
        file_name=resume.file_name,
        file_size_bytes=resume.file_size_bytes,
        mime_type=resume.mime_type,
        parse_status=resume.parse_status,
        ats_score=resume.ats_score,
        extracted_skills=resume.extracted_skills,
        detected_cgpa=resume.detected_cgpa,
        detected_education=resume.detected_education,
        experience_summary=resume.experience_summary,
        is_active_resume=True,
        created_at=resume.created_at,
        cloudinary_public_id=resume.cloudinary_public_id,
        cloudinary_url=resume.cloudinary_url,
    )


@router.delete(
    "/{resume_id}",
    status_code=status.HTTP_200_OK,
    summary="Delete a student resume",
    description="Deletes resume metadata and Cloudinary asset with ownership checks.",
)
def delete_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Deletes the specified resume with ownership checks."""
    ResumeService.delete_resume(db, resume_id, current_user)
    return {"message": "Resume deleted successfully", "id": str(resume_id)}
