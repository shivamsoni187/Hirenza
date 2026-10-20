"""Interviews API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.get("/status")
def interviews_status():
    """Placeholder endpoint checking interviews module readiness."""
    return {"module": "interviews", "status": "placeholder"}
