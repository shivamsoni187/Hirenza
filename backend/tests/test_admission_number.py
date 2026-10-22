"""Unit and integration tests for College Admission Number validation and uniqueness."""

import uuid
import pytest
from fastapi import status
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from unittest.mock import patch

from app.core.security import get_password_hash
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User

TEST_DB_URL = "sqlite:///:memory:"
engine = create_engine(
    TEST_DB_URL,
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.rollback()
        db.close()


@pytest.fixture
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


def test_student_registration_valid_admission_number_succeeds(client: TestClient, db_session):
    """A valid 11-character admission number (4 digits year, 4 letters program, 3 digits roll) succeeds."""
    email = f"student_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "Kavita Rao",
        "email": email,
        "password": "Password123!",
        "role": "student",
        "admission_number": "2024BTCS073",
        "college": "National Institute of Technology",
        "department": "Computer Science & Engineering",
        "graduationYear": 2026,
    }

    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == status.HTTP_201_CREATED, res.text
    data = res.json()
    assert data["user"]["admissionNumber"] == "2024BTCS073"

    # Verify persistence
    user = db_session.execute(select(User).where(User.email == email)).scalar_one_or_none()
    assert user is not None
    assert user.student_profile.admission_number == "2024BTCS073"


def test_student_registration_lowercase_admission_number_normalized(client: TestClient, db_session):
    """A lowercase admission number (e.g. 2024btcs074) is normalized to uppercase upon storage."""
    email = f"student_lc_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "Rohit Verma",
        "email": email,
        "password": "Password123!",
        "role": "student",
        "admission_number": "2024btcs074",
    }

    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == status.HTTP_201_CREATED, res.text
    assert res.json()["user"]["admissionNumber"] == "2024BTCS074"

    user = db_session.execute(select(User).where(User.email == email)).scalar_one_or_none()
    assert user.student_profile.admission_number == "2024BTCS074"


def test_student_registration_missing_admission_number_rejected(client: TestClient):
    """Missing or empty admission number for student registration is rejected with 422."""
    email = f"no_adm_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "Student Without ID",
        "email": email,
        "password": "Password123!",
        "role": "student",
    }

    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "admission number is mandatory" in res.json()["detail"].lower()


@pytest.mark.parametrize("invalid_adm", [
    "24BTCS073",      # 2 digits year instead of 4
    "2024CS073",       # 2 letters program instead of 4
    "2024BTCSE073",    # 5 letters program instead of 4
    "2024BTCS73",      # 2 digits roll instead of 3
    "2024BTCS0073",    # 4 digits roll instead of 3
    "2024BTCS07A",     # Letter in roll sequence
    "YYYYBTCS073",     # Non-numeric year
    "2024-BTCS-073",   # Extra hyphens
])
def test_student_registration_malformed_admission_number_rejected(client: TestClient, invalid_adm):
    """Malformed admission numbers violating ^[0-9]{4}[A-Z]{4}[0-9]{3}$ are rejected with 422."""
    email = f"bad_adm_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "Bad ID Student",
        "email": email,
        "password": "Password123!",
        "role": "student",
        "admission_number": invalid_adm,
    }

    res = client.post("/api/v1/auth/register", json=payload)
    assert res.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
    assert "format" in res.json()["detail"].lower()


def test_student_registration_duplicate_admission_number_rejected(client: TestClient):
    """Registering with an already existing admission number is rejected with HTTP 409 Conflict."""
    shared_adm = "2024BTCS199"
    email1 = f"first_student_{uuid.uuid4().hex[:8]}@placera.edu"
    email2 = f"second_student_{uuid.uuid4().hex[:8]}@placera.edu"

    # Register first student
    res1 = client.post("/api/v1/auth/register", json={
        "name": "Original Student",
        "email": email1,
        "password": "Password123!",
        "role": "student",
        "admission_number": shared_adm,
    })
    assert res1.status_code == status.HTTP_201_CREATED

    # Attempt second registration with same admission number
    res2 = client.post("/api/v1/auth/register", json={
        "name": "Duplicate Student",
        "email": email2,
        "password": "Password123!",
        "role": "student",
        "admission_number": shared_adm,
    })
    assert res2.status_code == status.HTTP_409_CONFLICT
    assert "already registered" in res2.json()["detail"].lower()


def test_placement_officer_registration_does_not_require_admission_number(client: TestClient):
    """Placement officer registration does NOT require an admission number."""
    email = f"officer_{uuid.uuid4().hex[:8]}@placera.edu"
    res = client.post("/api/v1/auth/register", json={
        "name": "Prof. TPO",
        "email": email,
        "password": "SecurePassword123!",
        "role": "placement_officer",
    })
    assert res.status_code == status.HTTP_201_CREATED
    assert res.json()["user"]["role"] == "placement_officer"
    assert res.json()["user"]["admissionNumber"] is None


def test_google_signup_new_student_valid_admission_number(client: TestClient, db_session):
    """New visitor registering via Google with valid admission number succeeds."""
    unique_sub = f"google-sub-{uuid.uuid4().hex[:10]}"
    email = f"google.student.{uuid.uuid4().hex[:8]}@placera.edu"
    mock_payload = {
        "sub": unique_sub,
        "email": email,
        "email_verified": True,
        "name": "Google Student",
        "picture": "https://lh3.googleusercontent.com/avatar.jpg",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        res = client.post(
            "/api/v1/auth/google",
            json={"id_token": "valid_token", "admission_number": "2024BTCS333"},
        )
        assert res.status_code == 200
        assert res.json()["user"]["role"] == "student"
        assert res.json()["user"]["admissionNumber"] == "2024BTCS333"

        # Verify DB
        user = db_session.execute(select(User).where(User.email == email)).scalar_one_or_none()
        assert user is not None
        assert user.student_profile.admission_number == "2024BTCS333"


def test_google_signin_existing_student_does_not_require_admission_number(client: TestClient, db_session):
    """Existing linked student signing in via Google does not need to provide admission number again."""
    google_sub = f"google-sub-{uuid.uuid4().hex[:10]}"
    email = f"linked.student.{uuid.uuid4().hex[:8]}@placera.edu"

    # Pre-provision existing user in DB
    user = User(
        id=uuid.uuid4(),
        email=email,
        hashed_password=get_password_hash("Password123!"),
        role="student",
        is_active=True,
        is_verified=True,
        google_id=google_sub,
        auth_provider="google",
    )
    db_session.add(user)
    db_session.flush()

    profile = StudentProfile(
        user_id=user.id,
        full_name="Linked Student",
        admission_number="2024BTCS555",
        college="Placera Tech",
        department="Computer Science",
        graduation_year=2026,
    )
    db_session.add(profile)
    db_session.commit()

    mock_payload = {
        "sub": google_sub,
        "email": email,
        "email_verified": True,
        "name": "Linked Student",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        # Sign in with NO admission_number in body
        res = client.post(
            "/api/v1/auth/google",
            json={"id_token": "valid_linked_token"},
        )
        assert res.status_code == 200
        assert res.json()["user"]["email"] == email
        assert res.json()["user"]["admissionNumber"] == "2024BTCS555"
