"""Student progress API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/student-progress", tags=["Student Progress"])


@router.get("/status")
def student_progress_status():
    """Placeholder endpoint checking student_progress module readiness."""
    return {"module": "student_progress", "status": "placeholder"}
