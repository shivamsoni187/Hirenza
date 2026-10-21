from fastapi import APIRouter
from app.api.v1.endpoints import auth, students, jobs, candidates, matches, analytics
from app.modules.interviews.router import router as interviews_router

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(students.router, prefix="/students", tags=["Students"])
api_router.include_router(jobs.router, prefix="/jobs", tags=["Jobs & Drives"])
api_router.include_router(candidates.router, prefix="/candidates", tags=["Candidates"])
api_router.include_router(matches.router, prefix="/matches", tags=["Matching & Vectors"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(interviews_router, prefix="/interviews", tags=["Interview Preparation"])
