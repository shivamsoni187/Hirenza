"""API v1 Router aggregator.

Consolidates health checks, database readiness probes, module domain routes, and preserved endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db

# Import domain module routers
from app.modules.auth import router as auth_module_router
from app.modules.users import router as users_module_router
from app.modules.resumes import router as resumes_module_router
from app.modules.student_progress import router as student_progress_module_router
from app.modules.jobs import router as jobs_module_router
from app.modules.applications import router as applications_module_router
from app.modules.matching import router as matching_module_router
from app.modules.interviews import router as interviews_module_router
from app.modules.notifications import router as notifications_module_router

# Import endpoint routers
from app.api.v1.endpoints import (
    analytics as legacy_analytics,
    candidates as legacy_candidates,
    jobs as legacy_jobs,
    matches as legacy_matches,
    students as legacy_students,
)

api_router = APIRouter()


@api_router.get("/health", tags=["Health & Readiness"])
def health_check():
    """Basic health check endpoint to verify backend service status (liveness probe)."""
    return {
        "status": "healthy",
        "message": "Hirenza API is running",
        "service": settings.PROJECT_NAME,
        "version": "1.0.0",
        "environment": settings.APP_ENV,
    }


@api_router.get("/ready", tags=["Health & Readiness"])
@api_router.get("/health/db", tags=["Health & Readiness"])
def database_readiness(db: Session = Depends(get_db)):
    """Database readiness probe executing SELECT 1 to verify active PostgreSQL connectivity."""
    try:
        result = db.execute(text("SELECT 1")).scalar()
        if result != 1:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={"status": "unhealthy", "database": "unexpected response", "result": result},
            )
        return {
            "status": "ready",
            "database": "connected",
            "message": "Database is ready and accepting queries",
            "version": "1.0.0",
        }
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={"status": "unhealthy", "database": "disconnected", "error": str(exc)},
        )


# Real authentication router
api_router.include_router(auth_module_router, prefix="/auth", tags=["Authentication"])

# Real domain modules (Resumes, Job Drives, Applications, Notifications, Student Progress)
api_router.include_router(resumes_module_router)
api_router.include_router(jobs_module_router)
api_router.include_router(applications_module_router)
api_router.include_router(student_progress_module_router)
api_router.include_router(notifications_module_router, prefix="/notifications", tags=["Notifications"])

# Matching and Interviews domain routers
api_router.include_router(matching_module_router)
api_router.include_router(interviews_module_router)

# Preserved endpoints for teammate integration and legacy routes
api_router.include_router(legacy_students.router, prefix="/students", tags=["Students"])
api_router.include_router(legacy_candidates.router, prefix="/candidates", tags=["Candidates"])
api_router.include_router(legacy_matches.router, prefix="/matches", tags=["Matching & Vectors"])
api_router.include_router(legacy_analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(legacy_jobs.router, prefix="/legacy/jobs", tags=["Legacy Jobs - Mocks"])

# Modular namespace routes
api_router.include_router(users_module_router, prefix="/modules", tags=["Modules - Users"])
api_router.include_router(resumes_module_router, prefix="/modules", tags=["Modules - Resumes"])
api_router.include_router(jobs_module_router, prefix="/modules", tags=["Modules - Jobs"])
api_router.include_router(student_progress_module_router, prefix="/modules", tags=["Modules - Student Progress"])
api_router.include_router(applications_module_router, prefix="/modules", tags=["Modules - Applications"])
api_router.include_router(matching_module_router, prefix="/modules", tags=["Modules - Matching"])
api_router.include_router(interviews_module_router, prefix="/modules", tags=["Modules - Interviews"])
api_router.include_router(notifications_module_router, prefix="/modules/notifications", tags=["Modules - Notifications"])

__all__ = ["api_router", "health_check", "database_readiness"]
