"""Applications API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/applications", tags=["Applications"])


@router.get("/status")
def applications_status():
    """Placeholder endpoint checking applications module readiness."""
    return {"module": "applications", "status": "placeholder"}
