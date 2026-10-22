"""Unit, integration, and security tests for Google Sign-In and Sign-Up."""

from unittest.mock import MagicMock, patch
import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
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


def test_google_auth_missing_client_id_returns_503(client):
    """When GOOGLE_CLIENT_ID is not configured, endpoint returns 503."""
    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", None):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "some_dummy_token_value_here"},
        )
        assert response.status_code == 503
        assert "Google Sign-In is not configured" in response.json()["detail"]


def test_google_auth_invalid_token_returns_401(client):
    """When google id token verification fails, returns 401."""
    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", side_effect=ValueError("Token invalid signature")):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "invalid_signature_token_123"},
        )
        assert response.status_code == 401
        assert "verification failed" in response.json()["detail"].lower()


def test_google_auth_unverified_email_returns_400(client):
    """When Google says email_verified=False, reject with 400."""
    mock_payload = {
        "sub": "google-sub-111",
        "email": "unverified@example.com",
        "email_verified": False,
        "name": "Unverified User",
    }
    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "mock_id_token_12345"},
        )
        assert response.status_code == 400
        assert "not verified by Google" in response.json()["detail"]


def test_google_auth_new_user_provisions_student_only(client, db_session):
    """New visitor via Google is ALWAYS provisioned as student, never placement officer."""
    unique_sub = f"google-sub-{uuid.uuid4().hex[:10]}"
    email = f"student.google.{uuid.uuid4().hex[:8]}@example.com"
    mock_payload = {
        "sub": unique_sub,
        "email": email,
        "email_verified": True,
        "name": "Priya Sharma",
        "picture": "https://lh3.googleusercontent.com/avatar.jpg",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "valid_mock_token_for_new_user", "admission_number": "2024BTCS999"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["user"]["email"] == email
        assert data["user"]["role"] == "student"  # Enforces student role
        assert data["user"]["name"] == "Priya Sharma"

        # Verify database record
        user = db_session.query(User).filter_by(email=email).first()
        assert user is not None
        assert user.role == "student"
        assert user.google_id == unique_sub
        assert user.auth_provider == "google"
        assert user.is_verified is True
        assert user.student_profile is not None
        assert user.student_profile.full_name == "Priya Sharma"
        assert user.student_profile.admission_number == "2024BTCS999"
        assert user.student_profile.avatar_url == "https://lh3.googleusercontent.com/avatar.jpg"


def test_google_auth_new_user_missing_admission_number_rejected(client, db_session):
    """New visitor registering via Google without admission number is rejected with 422."""
    unique_sub = f"google-sub-{uuid.uuid4().hex[:10]}"
    email = f"student.noadm.{uuid.uuid4().hex[:8]}@example.com"
    mock_payload = {
        "sub": unique_sub,
        "email": email,
        "email_verified": True,
        "name": "No Adm Student",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "valid_token_but_no_adm"},
        )
        assert response.status_code == 422
        assert "admission number" in response.json()["detail"].lower()


def test_google_auth_existing_user_linking_success(client, db_session):
    """Existing email/password user signing in with verified Google identity gets linked safely."""
    email = f"existing.user.{uuid.uuid4().hex[:8]}@example.com"
    user = User(
        id=uuid.uuid4(),
        email=email,
        hashed_password=get_password_hash("ExistingPassword123!"),
        role="student",
        is_active=True,
        is_verified=False,
    )
    db_session.add(user)
    db_session.flush()

    profile = StudentProfile(
        user_id=user.id,
        full_name="Existing Student",
        college="Placera Tech",
        department="IT",
        graduation_year=2026,
    )
    db_session.add(profile)
    db_session.commit()

    google_sub = f"google-sub-{uuid.uuid4().hex[:10]}"
    mock_payload = {
        "sub": google_sub,
        "email": email,
        "email_verified": True,
        "name": "Existing Student",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "valid_token_for_existing_student"},
        )
        assert response.status_code == 200
        assert response.json()["user"]["email"] == email

        # Verify Google sub was linked
        db_session.refresh(user)
        assert user.google_id == google_sub
        assert user.is_verified is True


def test_google_auth_preserves_placement_officer_role(client, db_session):
    """An authorized placement officer signing in with Google retains their officer role."""
    email = f"officer.google.{uuid.uuid4().hex[:8]}@placera.edu"
    google_sub = f"google-sub-{uuid.uuid4().hex[:10]}"
    officer = User(
        id=uuid.uuid4(),
        email=email,
        hashed_password=get_password_hash("OfficerSecret123!"),
        role="placement_officer",
        is_active=True,
        is_verified=True,
        google_id=google_sub,
    )
    db_session.add(officer)
    db_session.flush()

    profile = PlacementOfficerProfile(
        user_id=officer.id,
        full_name="Dr. Placement Officer",
        college="Placera University",
        department="TPO Cell",
        title="Head of Placements",
    )
    db_session.add(profile)
    db_session.commit()

    mock_payload = {
        "sub": google_sub,
        "email": email,
        "email_verified": True,
        "name": "Dr. Placement Officer",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "valid_officer_token"},
        )
        assert response.status_code == 200
        assert response.json()["user"]["role"] == "placement_officer"


def test_google_auth_duplicate_google_sub_mismatch_returns_409(client, db_session):
    """If account is already linked to Google Sub A, signing in with Google Sub B fails with 409."""
    email = f"hijack.target.{uuid.uuid4().hex[:8]}@example.com"
    user = User(
        id=uuid.uuid4(),
        email=email,
        hashed_password=get_password_hash("Pass123!"),
        role="student",
        is_active=True,
        google_id="original-google-sub-AAA",
    )
    db_session.add(user)
    db_session.commit()

    mock_payload = {
        "sub": "malicious-google-sub-BBB",
        "email": email,
        "email_verified": True,
        "name": "Different Google Account",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "mismatched_sub_token"},
        )
        assert response.status_code == 409
        assert "linked to a different Google account" in response.json()["detail"]


def test_google_auth_wrong_audience_rejected(client):
    """When token audience does not match configured GOOGLE_CLIENT_ID, reject with 401."""
    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "configured-placera-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", side_effect=ValueError("Token audience doesn't match client ID")):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "token_with_foreign_audience"},
        )
        assert response.status_code == 401
        assert "verification failed" in response.json()["detail"].lower()


def test_google_auth_expired_token_rejected(client):
    """When token is expired, Google verification raises ValueError and endpoint returns 401."""
    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "configured-placera-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", side_effect=ValueError("Token used too late: token expired")):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "expired_google_id_token"},
        )
        assert response.status_code == 401
        assert "verification failed" in response.json()["detail"].lower()


def test_google_auth_missing_sub_rejected(client):
    """When token payload is missing 'sub' identifier, reject with 400."""
    mock_payload = {
        "email": "user.without.sub@example.com",
        "email_verified": True,
        "name": "No Sub User",
    }
    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "token_missing_sub"},
        )
        assert response.status_code == 400
        assert "subject identifier" in response.json()["detail"].lower()


def test_google_auth_inactive_account_rejected(client, db_session):
    """When an existing user account has been deactivated, reject with 401."""
    email = f"deactivated.{uuid.uuid4().hex[:8]}@example.com"
    user = User(
        id=uuid.uuid4(),
        email=email,
        hashed_password=get_password_hash("SecretPass123!"),
        role="student",
        is_active=False,  # Deactivated
    )
    db_session.add(user)
    db_session.commit()

    mock_payload = {
        "sub": f"google-sub-{uuid.uuid4().hex[:8]}",
        "email": email,
        "email_verified": True,
        "name": "Deactivated Student",
    }

    with patch("app.core.config.settings.GOOGLE_CLIENT_ID", "mock-google-client-id"), \
         patch("google.oauth2.id_token.verify_oauth2_token", return_value=mock_payload):
        response = client.post(
            "/api/v1/auth/google",
            json={"id_token": "token_for_deactivated_user"},
        )
        assert response.status_code == 401
        assert "inactive" in response.json()["detail"].lower()

