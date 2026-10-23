"""Tests for Hirenza Backend health checks, database readiness probes, and base endpoints."""

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db.session import get_db


def test_api_v1_health(client: TestClient):
    """Verify that GET /api/v1/health returns HTTP 200 and running status (basic liveness)."""
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["message"] == "Hirenza API is running"
    assert "version" in data
    assert "service" in data


def test_root_health_alias(client: TestClient):
    """Verify that root /health alias is reachable and healthy."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"


def test_api_v1_database_readiness(client: TestClient):
    """Verify that GET /api/v1/ready executes SELECT 1 and reports database connectivity."""
    response = client.get("/api/v1/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert data["database"] == "connected"


def test_api_v1_health_db_alias(client: TestClient):
    """Verify that GET /api/v1/health/db executes SELECT 1 and returns ready status."""
    response = client.get("/api/v1/health/db")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert data["database"] == "connected"


def test_root_readiness_alias(client: TestClient):
    """Verify that root /ready alias responds with 200 OK and connected status."""
    response = client.get("/ready")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ready"
    assert data["database"] == "connected"


def test_get_db_dependency():
    """Verify that get_db dependency yields an active SQLAlchemy Session that executes SELECT 1."""
    gen = get_db()
    session = next(gen)
    try:
        result = session.execute(text("SELECT 1")).scalar()
        assert result == 1
    finally:
        try:
            next(gen)
        except StopIteration:
            pass


def test_root_endpoint(client: TestClient):
    """Verify that GET / returns welcome payload with documentation and readiness links."""
    response = client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "Welcome to Hirenza Backend API" in data["message"]
    assert "docs_url" in data
    assert "ready_url" in data


def test_domain_module_status_endpoints(client: TestClient):
    """Verify that domain module placeholder status endpoints respond properly."""
    modules = [
        "users",
        "resumes",
        "student-progress",
        "applications",
        "matching",
        "interviews",
    ]
    for mod in modules:
        response = client.get(f"/api/v1/modules/{mod}/status")
        assert response.status_code == 200, f"Failed for module {mod}: {response.text}"
        data = response.json()
        assert data["status"] == "placeholder"
