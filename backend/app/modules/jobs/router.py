"""Jobs API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/jobs", tags=["Jobs"])


@router.get("/status")
def jobs_status():
    """Placeholder endpoint checking jobs module readiness."""
    return {"module": "jobs", "status": "placeholder"}
