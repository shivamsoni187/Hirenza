"""Users API router placeholder."""

from fastapi import APIRouter

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/status")
def users_status():
    """Placeholder endpoint checking users module readiness."""
    return {"module": "users", "status": "placeholder"}
