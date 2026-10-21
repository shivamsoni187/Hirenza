"""Focused integration and unit tests for Application Status Update endpoint.

Tests:
1. Successful status update by authenticated placement officer.
2. Status persistence and updated_at timestamp advancement.
3. Friendly status string normalization ('under review' -> 'UNDER_REVIEW').
4. Invalid status rejection with HTTP 422 Unprocessable Entity.
5. Missing application returns HTTP 404 Not Found.
6. Student role access denied with HTTP 403 Forbidden.
7. Unauthenticated request rejected with HTTP 401 Unauthorized.
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import uuid
import pytest
from fastapi import HTTPException
from unittest.mock import MagicMock

from app.modules.applications.models import Application
from app.modules.applications.schemas import ApplicationStatusUpdate
from app.modules.applications.service import ApplicationService, VALID_APPLICATION_STATUSES
from app.modules.auth.dependencies import require_placement_officer
from app.modules.users.models import User, StudentProfile
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume


@pytest.fixture
def sample_application():
    """Builds an isolated in-memory Application entity for unit and service tests."""
    app_id = uuid.uuid4()
    job_id = uuid.uuid4()
    student_id = uuid.uuid4()
    resume_id = uuid.uuid4()

    user = User(
        id=student_id,
        email="test.student@placera.edu",
        hashed_password="dummy_hash",
        role="student",
        is_active=True,
    )
    profile = StudentProfile(
        id=uuid.uuid4(),
        user_id=student_id,
        full_name="Aarav Sharma",
        college="National Institute of Technology",
        department="Computer Science",
        graduation_year=2026,
        cgpa=8.92,
        readiness_score=90,
    )
    user.student_profile = profile

    job = JobDrive(
        id=job_id,
        created_by_officer_id=uuid.uuid4(),
        title="Software Development Engineer - I",
        company="NexusCloud Technologies",
        location="Bengaluru, India",
        salary_range="₹18 - ₹24 LPA",
        category="Software Development",
        min_cgpa=7.5,
        skills_required=["React", "FastAPI", "Python"],
        description="Core platform backend engineering.",
        status="ACTIVE",
    )

    resume = Resume(
        id=resume_id,
        student_id=student_id,
        file_name="Aarav_Resume.pdf",
        storage_key="resumes/aarav.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
        extracted_skills=["Python", "FastAPI", "React"],
        ats_score=92,
    )

    app = Application(
        id=app_id,
        job_id=job_id,
        student_id=student_id,
        resume_id=resume_id,
        status="APPLIED",
        match_score_snapshot=90.0,
        officer_notes=None,
        applied_at=datetime(2026, 10, 15, 10, 0, 0, tzinfo=timezone.utc),
        updated_at=datetime(2026, 10, 15, 10, 0, 0, tzinfo=timezone.utc),
    )
    app.job_drive = job
    app.student = user
    app.resume = resume
    return app


@pytest.fixture
def placement_officer():
    """Mock placement officer user entity."""
    return User(
        id=uuid.uuid4(),
        email="officer.sharma@placera.edu",
        hashed_password="dummy_hash",
        role="placement_officer",
        is_active=True,
    )


@pytest.fixture
def student_user():
    """Mock student user entity."""
    return User(
        id=uuid.uuid4(),
        email="student.beta@placera.edu",
        hashed_password="dummy_hash",
        role="student",
        is_active=True,
    )


class MockQuery:
    def __init__(self, item):
        self.item = item

    def options(self, *args, **kwargs):
        return self

    def filter(self, *args, **kwargs):
        return self

    def first(self):
        return self.item


class MockDbSession:
    """Mock SQLAlchemy session recording commits and refreshes."""

    def __init__(self, application=None):
        self.application = application
        self.committed = False
        self.refreshed = False

    def query(self, model):
        return MockQuery(self.application)

    def add(self, obj):
        pass

    def flush(self):
        pass

    def commit(self):
        self.committed = True

    def refresh(self, obj):
        self.refreshed = True


# =========================================================================
# 1. Service-Level Unit Tests (Persistence, Logic, Error Handling)
# =========================================================================

def test_service_successful_status_update(sample_application, placement_officer):
    """Verify application status updates to SHORTLISTED and persists officer notes."""
    mock_db = MockDbSession(sample_application)
    initial_updated_at = sample_application.updated_at

    payload = ApplicationStatusUpdate(
        status="SHORTLISTED",
        officer_notes="Candidate has strong FastAPI background.",
    )

    result = ApplicationService.update_application_status(
        db=mock_db,
        application_id=sample_application.id,
        payload=payload,
        current_user=placement_officer,
    )

    assert result.status == "SHORTLISTED"
    assert result.officer_notes == "Candidate has strong FastAPI background."
    assert sample_application.status == "SHORTLISTED"
    assert sample_application.officer_notes == "Candidate has strong FastAPI background."
    assert sample_application.updated_at > initial_updated_at
    assert mock_db.committed is True
    assert mock_db.refreshed is True


def test_service_status_normalization(sample_application, placement_officer):
    """Verify friendly display names like 'interview scheduled' normalize to canonical DB enum."""
    mock_db = MockDbSession(sample_application)

    for friendly, canonical in [
        ("interview scheduled", "INTERVIEW_SCHEDULED"),
        ("interview-scheduled", "INTERVIEW_SCHEDULED"),
        ("Under Review", "UNDER_REVIEW"),
        ("under-review", "UNDER_REVIEW"),
        ("rejected", "REJECTED"),
        ("Selected", "SELECTED"),
    ]:
        payload = ApplicationStatusUpdate(status=friendly)
        result = ApplicationService.update_application_status(
            db=mock_db,
            application_id=sample_application.id,
            payload=payload,
            current_user=placement_officer,
        )
        assert result.status == canonical
        assert sample_application.status == canonical


def test_service_student_role_denied_raises_403(sample_application, student_user):
    """Verify defense-in-depth: ApplicationService directly rejects non-officer roles with HTTP 403."""
    mock_db = MockDbSession(sample_application)
    payload = ApplicationStatusUpdate(status="SHORTLISTED")

    with pytest.raises(HTTPException) as exc_info:
        ApplicationService.update_application_status(
            db=mock_db,
            application_id=sample_application.id,
            payload=payload,
            current_user=student_user,
        )

    assert exc_info.value.status_code == 403
    assert "placement officer role privileges required" in exc_info.value.detail


def test_service_invalid_status_raises_422(sample_application, placement_officer):
    """Verify invalid statuses raise HTTP 422 with informative allowed values message."""
    mock_db = MockDbSession(sample_application)
    payload = ApplicationStatusUpdate(status="HIRED_PROMOTED")

    with pytest.raises(HTTPException) as exc_info:
        ApplicationService.update_application_status(
            db=mock_db,
            application_id=sample_application.id,
            payload=payload,
            current_user=placement_officer,
        )

    assert exc_info.value.status_code == 422
    assert "Invalid application status 'HIRED_PROMOTED'" in exc_info.value.detail
    for status_val in VALID_APPLICATION_STATUSES:
        assert status_val in exc_info.value.detail


def test_service_missing_application_raises_404(placement_officer):
    """Verify requesting an update on a non-existent application raises HTTP 404."""
    mock_db = MockDbSession(application=None)
    missing_id = uuid.uuid4()
    payload = ApplicationStatusUpdate(status="SHORTLISTED")

    with pytest.raises(HTTPException) as exc_info:
        ApplicationService.update_application_status(
            db=mock_db,
            application_id=missing_id,
            payload=payload,
            current_user=placement_officer,
        )

    assert exc_info.value.status_code == 404
    assert f"Application '{missing_id}' not found." in exc_info.value.detail


# =========================================================================
# 2. Authorization and RBAC Enforcement Tests
# =========================================================================

@pytest.mark.asyncio
async def test_require_placement_officer_allows_officer(placement_officer):
    """Verify require_placement_officer dependency allows placement_officer role."""
    user = await require_placement_officer(current_user=placement_officer)
    assert user.role == "placement_officer"


@pytest.mark.asyncio
async def test_require_placement_officer_denies_student(student_user):
    """Verify require_placement_officer dependency denies student role with HTTP 403."""
    with pytest.raises(HTTPException) as exc_info:
        await require_placement_officer(current_user=student_user)

    assert exc_info.value.status_code == 403
    assert "placement officer role privileges required" in exc_info.value.detail


# =========================================================================
# 3. HTTP Route Integration Tests (PATCH /api/v1/applications/{id}/status)
# =========================================================================

def test_route_successful_update_officer(sample_application, placement_officer):
    """Verify PATCH /api/v1/applications/{id}/status succeeds with placement officer auth."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.db.session import get_db

    mock_db = MockDbSession(sample_application)
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[require_placement_officer] = lambda: placement_officer

    client = TestClient(app)
    try:
        res = client.patch(
            f"/api/v1/applications/{sample_application.id}/status",
            json={"status": "SHORTLISTED", "officer_notes": "Advancing candidate to technical round."},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "SHORTLISTED"
        assert data["officer_notes"] == "Advancing candidate to technical round."
        assert sample_application.status == "SHORTLISTED"
        assert sample_application.officer_notes == "Advancing candidate to technical round."
        assert mock_db.committed is True
    finally:
        app.dependency_overrides.clear()


def test_route_invalid_status_returns_422(sample_application, placement_officer):
    """Verify PATCH returns 422 for invalid status string."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.db.session import get_db

    mock_db = MockDbSession(sample_application)
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[require_placement_officer] = lambda: placement_officer

    client = TestClient(app)
    try:
        res = client.patch(
            f"/api/v1/applications/{sample_application.id}/status",
            json={"status": "INVALID_STATUS"},
        )
        assert res.status_code == 422
        data = res.json()
        assert "Invalid application status 'INVALID_STATUS'" in data["detail"]
    finally:
        app.dependency_overrides.clear()


def test_route_missing_application_returns_404(placement_officer):
    """Verify PATCH returns 404 when application ID does not exist."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.db.session import get_db

    mock_db = MockDbSession(application=None)
    missing_id = uuid.uuid4()
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[require_placement_officer] = lambda: placement_officer

    client = TestClient(app)
    try:
        res = client.patch(
            f"/api/v1/applications/{missing_id}/status",
            json={"status": "SHORTLISTED"},
        )
        assert res.status_code == 404
        data = res.json()
        assert f"Application '{missing_id}' not found." in data["detail"]
    finally:
        app.dependency_overrides.clear()


def test_route_student_denied_returns_403(sample_application, student_user):
    """Verify PATCH returns 403 Forbidden when accessed with student privileges."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.db.session import get_db
    from app.modules.auth.dependencies import get_current_user

    mock_db = MockDbSession(sample_application)
    app.dependency_overrides[get_db] = lambda: mock_db
    app.dependency_overrides[get_current_user] = lambda: student_user

    client = TestClient(app)
    try:
        res = client.patch(
            f"/api/v1/applications/{sample_application.id}/status",
            json={"status": "SHORTLISTED"},
        )
        assert res.status_code == 403
        data = res.json()
        assert "placement officer role privileges required" in data["detail"]
    finally:
        app.dependency_overrides.clear()


def test_route_unauthenticated_returns_401(sample_application):
    """Verify PATCH returns 401 Unauthorized when no credentials are provided."""
    from fastapi.testclient import TestClient
    from app.main import app
    from app.db.session import get_db

    mock_db = MockDbSession(sample_application)
    app.dependency_overrides[get_db] = lambda: mock_db

    client = TestClient(app)
    try:
        res = client.patch(
            f"/api/v1/applications/{sample_application.id}/status",
            json={"status": "SHORTLISTED"},
        )
        assert res.status_code == 401
    finally:
        app.dependency_overrides.clear()


# =========================================================================
# 4. Isolated SQLite Integration Tests (Database-Level Persistence)
# =========================================================================

def test_integration_sqlite_status_update_persists():
    """Verify application status update persists in the isolated SQLite test database."""
    from app.db.session import SessionLocal
    from app.core.security import create_access_token
    from fastapi.testclient import TestClient
    from app.main import app

    db = SessionLocal()
    unique_suffix = uuid.uuid4().hex[:8]

    officer_user = User(
        email=f"integ_officer_{unique_suffix}@placera.edu",
        hashed_password="hashed_password",
        role="placement_officer",
        is_active=True,
    )
    student_user = User(
        email=f"integ_student_{unique_suffix}@placera.edu",
        hashed_password="hashed_password",
        role="student",
        is_active=True,
    )
    db.add_all([officer_user, student_user])
    db.commit()
    db.refresh(officer_user)
    db.refresh(student_user)

    student_profile = StudentProfile(
        user_id=student_user.id,
        full_name="Integration Candidate",
        college="Placera Tech Institute",
        department="Computer Science",
        graduation_year=2026,
        readiness_score=88,
    )
    job_drive = JobDrive(
        created_by_officer_id=officer_user.id,
        title="Full Stack Engineer",
        company="IntegTech Solutions",
        location="Remote",
        category="Software Engineering",
        salary_range="₹12 - ₹16 LPA",
        deadline=date.today() + timedelta(days=30),
        skills_required=["Python", "FastAPI"],
        description="Comprehensive integration test drive.",
        status="ACTIVE",
    )
    resume = Resume(
        student_id=student_user.id,
        file_name="candidate_resume.pdf",
        storage_key=f"resumes/{unique_suffix}.pdf",
        file_size_bytes=2048,
        parse_status="PARSED",
    )
    db.add_all([student_profile, job_drive, resume])
    db.commit()
    db.refresh(job_drive)
    db.refresh(resume)

    app_record = Application(
        job_id=job_drive.id,
        student_id=student_user.id,
        resume_id=resume.id,
        status="APPLIED",
        match_score_snapshot=Decimal("88.00"),
    )
    db.add(app_record)
    db.commit()
    db.refresh(app_record)
    app_id = app_record.id
    initial_updated_at = app_record.updated_at
    db.close()

    # Issue live HTTP PATCH using JWT token for the placement officer
    officer_token = create_access_token({"sub": str(officer_user.id), "role": "placement_officer"})
    client = TestClient(app)
    response = client.patch(
        f"/api/v1/applications/{app_id}/status",
        headers={"Authorization": f"Bearer {officer_token}"},
        json={
            "status": "Interview Scheduled",
            "officer_notes": "Passed technical screening.",
        },
    )

    assert response.status_code == 200
    res_data = response.json()
    assert res_data["status"] == "INTERVIEW_SCHEDULED"
    assert res_data["officer_notes"] == "Passed technical screening."

    # Verify persistence using a new isolated database session
    verify_db = SessionLocal()
    persisted_app = verify_db.query(Application).filter(Application.id == app_id).first()
    assert persisted_app is not None
    assert persisted_app.status == "INTERVIEW_SCHEDULED"
    assert persisted_app.officer_notes == "Passed technical screening."
    assert persisted_app.updated_at >= initial_updated_at
    verify_db.close()

