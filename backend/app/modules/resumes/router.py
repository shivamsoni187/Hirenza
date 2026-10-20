"""Resumes API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/resumes", tags=["Resumes"])


@router.get("/status")
def resumes_status():
    """Placeholder endpoint checking resumes module readiness."""
    return {"module": "resumes", "status": "placeholder"}
