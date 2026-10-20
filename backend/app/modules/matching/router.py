"""Matching API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/matching", tags=["Matching"])


@router.get("/status")
def matching_status():
    """Placeholder endpoint checking matching module readiness."""
    return {"module": "matching", "status": "placeholder"}
