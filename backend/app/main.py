"""Hirenza FastAPI Main Application."""

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse
from sqlalchemy.orm import Session

from app.api.v1.router import api_router, database_readiness, health_check
from app.core.config import settings
import app.db.models  # noqa: F401 - Register all SQLAlchemy models in metadata registry
from app.db.session import get_db

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
    description="Hirenza AI-Powered Campus Placement & Career Intelligence Platform Backend API",
    version="1.0.0",
)

# CORS middleware for frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", tags=["Health & Readiness"], include_in_schema=False)
def root_health():
    """Root alias health check endpoint for container liveness probes."""
    return health_check()


@app.get("/ready", tags=["Health & Readiness"], include_in_schema=False)
def root_readiness(db: Session = Depends(get_db)):
    """Root alias readiness probe verifying active database connectivity."""
    return database_readiness(db=db)


@app.get("/docs", include_in_schema=False)
def root_docs():
    """Redirect root /docs alias directly to Swagger documentation UI."""
    return RedirectResponse(url=f"{settings.API_V1_STR}/docs")


@app.get("/redoc", include_in_schema=False)
def root_redoc():
    """Redirect root /redoc alias directly to ReDoc documentation UI."""
    return RedirectResponse(url=f"{settings.API_V1_STR}/redoc")


@app.get("/", tags=["Root"])
def root():
    """Root entry point providing interactive documentation and readiness links."""
    return {
        "message": "Welcome to Hirenza Backend API",
        "docs_url": f"{settings.API_V1_STR}/docs",
        "health_url": f"{settings.API_V1_STR}/health",
        "ready_url": f"{settings.API_V1_STR}/ready",
    }


# Include aggregated API v1 router (provides /api/v1/health and /api/v1/ready)
app.include_router(api_router, prefix=settings.API_V1_STR)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
