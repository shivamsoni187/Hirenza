from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.api.v1.api import api_router
from app.db.session import Base, engine, SessionLocal, database_url
from app.db.seed_questions import seed_questions
import app.models  # ensure models are registered

import logging

logger = logging.getLogger(__name__)

# Initialize database schema and seed questions only in local SQLite development mode.
# Shared databases (e.g. Neon PostgreSQL) are managed via migrations to prevent unexpected modifications.
if database_url.startswith("sqlite"):
    Base.metadata.create_all(bind=engine)
    try:
        with SessionLocal() as init_db:
            seed_questions(init_db)
    except Exception as exc:
        logger.warning("Local question seeding skipped or encountered error: %s", exc)

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json",
    docs_url=f"{settings.API_V1_STR}/docs",
    redoc_url=f"{settings.API_V1_STR}/redoc",
)

# Configure CORS for frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include v1 endpoints
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health", tags=["Health"])
def health_check():
    """Health check endpoint to verify backend service status."""
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "version": "1.0.0",
        "environment": settings.APP_ENV,
    }

@app.get("/", tags=["Root"])
def root():
    return {
        "message": "Welcome to Placera Backend API",
        "docs_url": f"{settings.API_V1_STR}/docs",
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=settings.PORT, reload=True)
