"""Pytest test configuration and fixtures."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.ext.compiler import compiles
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
import app.db.session as db_session
from app.db.models import Base

# Set test environment credentials for Cloudinary
settings.CLOUDINARY_CLOUD_NAME = "test-cloud"
settings.CLOUDINARY_API_KEY = "test-api-key"
settings.CLOUDINARY_API_SECRET = "test-api-secret"

# Allow SQLite to compile PostgreSQL JSONB fields as JSON for isolated test runs
@compiles(JSONB, "sqlite")
def compile_jsonb_sqlite(type_, compiler, **kw):
    return compiler.visit_JSON(type_, **kw)

# Unconditionally provision an isolated in-memory SQLite test database for pytest runs
# This guarantees tests never connect to or modify the shared Neon database regardless of environment configuration
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
Base.metadata.create_all(bind=test_engine)
TestSessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=test_engine,
    class_=Session,
    expire_on_commit=False,
)
db_session.engine = test_engine
db_session.SessionLocal = TestSessionLocal

from app.main import app


@pytest.fixture(autouse=True)
def mock_cloudinary(monkeypatch):
    """Automatically mocks Cloudinary network upload and destroy calls during tests."""
    def fake_upload(file_bytes, **kwargs):
        res_type = kwargs.get("resource_type", "raw")
        delivery_type = kwargs.get("type", "authenticated")
        pub_id = kwargs.get("public_id") or f"hirenza/test_{hash(file_bytes)}"
        fmt = "pdf" if res_type == "raw" else "png"
        return {
            "public_id": pub_id,
            "secure_url": f"https://res.cloudinary.com/test-cloud/{res_type}/{delivery_type}/{pub_id}.{fmt}",
            "bytes": len(file_bytes) if isinstance(file_bytes, (bytes, bytearray)) else 1024,
            "format": fmt,
            "resource_type": res_type,
            "type": delivery_type,
        }

    def fake_destroy(public_id, **kwargs):
        return {"result": "ok"}

    import cloudinary.uploader
    monkeypatch.setattr(cloudinary.uploader, "upload", fake_upload)
    monkeypatch.setattr(cloudinary.uploader, "destroy", fake_destroy)


@pytest.fixture(scope="session")
def client():
    """Provides a TestClient instance for API tests."""
    with TestClient(app) as test_client:
        yield test_client
