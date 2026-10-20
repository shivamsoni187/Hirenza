"""Applications API endpoints for student submission and placement cell review."""

from typing import List
import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.applications.schemas import (
    ApplicationCreate,
    ApplicationRead,
    ApplicationStatusUpdate,
)
from app.modules.applications.service import ApplicationService
from app.modules.auth.dependencies import (
    get_current_user,
    require_placement_officer,
    require_student,
)
from app.modules.users.models import User

router = APIRouter(prefix="/applications", tags=["Applications"])


@router.get("/status")
def applications_status():
    """Module health and readiness status probe."""
    return {"module": "applications", "status": "placeholder"}


@router.post(
    "/apply",
    response_model=ApplicationRead,
    status_code=status.HTTP_201_CREATED,
    summary="Apply for a campus placement drive",
    description="Submits an application for the authenticated student. Enforces active drive status, duplicate application checks, and resume association.",
)
def apply_to_job(
    payload: ApplicationCreate,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> ApplicationRead:
    """Submits a student application to an active job drive."""
    return ApplicationService.apply_to_job(db, current_user, payload)


@router.get(
    "/my",
    response_model=List[ApplicationRead],
    status_code=status.HTTP_200_OK,
    summary="List student's submitted applications",
    description="Returns all job drive applications submitted by the currently authenticated student.",
)
def get_my_applications(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
) -> List[ApplicationRead]:
    """Retrieves all applications belonging to the authenticated student."""
    return ApplicationService.get_my_applications(db, current_user)


@router.get(
    "/{application_id}",
    response_model=ApplicationRead,
    status_code=status.HTTP_200_OK,
    summary="Get application details by ID",
    description="Retrieves a specific application by UUID. Students can only access their own records.",
)
def get_application(
    application_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ApplicationRead:
    """Retrieves single application with ownership authorization."""
    return ApplicationService.get_application_by_id(db, application_id, current_user)


@router.get(
    "/job/{job_id}",
    response_model=List[ApplicationRead],
    status_code=status.HTTP_200_OK,
    summary="List all applications for a drive (Officer)",
    description="Allows a placement officer to retrieve all student applicants for a specific campus drive.",
)
def get_job_applications(
    job_id: uuid.UUID,
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> List[ApplicationRead]:
    """Retrieves all applicant submissions for a job drive."""
    return ApplicationService.get_job_applications(db, job_id)


@router.patch(
    "/{application_id}/status",
    response_model=ApplicationRead,
    status_code=status.HTTP_200_OK,
    summary="Update application status (Placement Officer)",
    description="Updates candidate application pipeline status and optional officer notes. Requires placement officer privileges.",
)
def update_application_status(
    application_id: uuid.UUID,
    payload: ApplicationStatusUpdate,
    current_user: User = Depends(require_placement_officer),
    db: Session = Depends(get_db),
) -> ApplicationRead:
    """Updates candidate application pipeline status and optional officer notes."""
    return ApplicationService.update_application_status(
        db=db,
        application_id=application_id,
        payload=payload,
        current_user=current_user,
    )
