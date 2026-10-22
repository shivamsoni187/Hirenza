"""Unit, integration, and security tests for Placera Password Reset and Recovery."""

from datetime import datetime, timedelta, timezone
import hashlib
from unittest.mock import patch
import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.config import settings
from app.core.security import get_password_hash, verify_password
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.auth.models import PasswordResetToken
from app.modules.users.models import StudentProfile, User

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


def create_test_user(db_session, email=None) -> User:
    unique_id = uuid.uuid4()
    user_email = email or f"student.reset.{unique_id.hex[:8]}@placera.edu"
    user = User(
        id=unique_id,
        email=user_email,
        hashed_password=get_password_hash("OriginalPassword123!"),
        role="student",
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    db_session.flush()

    profile = StudentProfile(
        user_id=user.id,
        full_name="Reset Test Student",
        college="Placera Tech Institute",
        department="Computer Science",
        graduation_year=2026,
    )
    db_session.add(profile)
    db_session.commit()
    db_session.refresh(user)
    return user


def test_forgot_password_unconfigured_smtp_returns_503(client):
    """When SMTP_HOST is not configured, API reports service unavailable honestly."""
    with patch("app.modules.auth.service.is_smtp_configured", return_value=False):
        response = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": "any.student@placera.edu"},
        )
        assert response.status_code == 503
        assert "Email delivery service is not configured" in response.json()["detail"]


def test_forgot_password_registered_user_sends_email_and_stores_hash(client, db_session):
    """Registered user generates a SHA-256 token hash and sends email, returning generic message."""
    user = create_test_user(db_session)
    with patch("app.modules.auth.service.is_smtp_configured", return_value=True), \
         patch("app.modules.auth.service.send_password_reset_email", return_value=(True, "OK")) as mock_send:
        response = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": user.email},
        )
        assert response.status_code == 200
        data = response.json()
        assert "If an account exists with that email address" in data["message"]

        # Verify email was called
        mock_send.assert_called_once()
        sent_email, reset_link = mock_send.call_args[0]
        assert sent_email == user.email
        assert "/reset-password?token=" in reset_link

        # Extract raw token from link
        raw_token = reset_link.split("token=")[1]
        token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

        # Verify database record exists with this hash
        record = db_session.query(PasswordResetToken).filter_by(token_hash=token_hash).first()
        assert record is not None
        assert record.user_id == user.id
        assert record.is_consumed is False
        exp = record.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)
        assert exp > datetime.now(timezone.utc)


def test_forgot_password_unknown_email_returns_identical_generic_message(client, db_session):
    """Prevent account enumeration: unknown email receives the exact same message and creates no token."""
    with patch("app.modules.auth.service.is_smtp_configured", return_value=True), \
         patch("app.modules.auth.service.send_password_reset_email") as mock_send:
        response = client.post(
            "/api/v1/auth/forgot-password",
            json={"email": f"unknown.{uuid.uuid4().hex[:8]}@placera.edu"},
        )
        assert response.status_code == 200
        assert "If an account exists with that email address" in response.json()["message"]
        mock_send.assert_not_called()


def test_verify_reset_token_valid(client, db_session):
    """Verifies that a fresh unconsumed token passes validation."""
    user = create_test_user(db_session)
    raw_token = f"valid_sample_test_token_{uuid.uuid4().hex}"
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    record = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        is_consumed=False,
    )
    db_session.add(record)
    db_session.commit()

    response = client.post(
        "/api/v1/auth/verify-reset-token",
        json={"token": raw_token},
    )
    assert response.status_code == 200
    assert "valid" in response.json()["message"].lower()


def test_verify_reset_token_invalid_or_expired(client, db_session):
    """Rejects unknown, expired, or already-used reset tokens with HTTP 400."""
    user = create_test_user(db_session)

    # 1. Non-existent token
    resp = client.post(
        "/api/v1/auth/verify-reset-token",
        json={"token": "non_existent_token_string_99999"},
    )
    assert resp.status_code == 400
    assert "invalid or has already been used" in resp.json()["detail"]

    # 2. Expired token
    expired_raw = f"expired_sample_test_token_{uuid.uuid4().hex}"
    exp_hash = hashlib.sha256(expired_raw.encode("utf-8")).hexdigest()
    exp_record = PasswordResetToken(
        user_id=user.id,
        token_hash=exp_hash,
        expires_at=datetime.now(timezone.utc) - timedelta(minutes=10),
        is_consumed=False,
    )
    db_session.add(exp_record)
    db_session.commit()

    resp = client.post(
        "/api/v1/auth/verify-reset-token",
        json={"token": expired_raw},
    )
    assert resp.status_code == 400
    assert "expired" in resp.json()["detail"].lower()

    # 3. Consumed token
    consumed_raw = f"consumed_sample_test_token_{uuid.uuid4().hex}"
    con_hash = hashlib.sha256(consumed_raw.encode("utf-8")).hexdigest()
    con_record = PasswordResetToken(
        user_id=user.id,
        token_hash=con_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        is_consumed=True,
    )
    db_session.add(con_record)
    db_session.commit()

    resp = client.post(
        "/api/v1/auth/verify-reset-token",
        json={"token": consumed_raw},
    )
    assert resp.status_code == 400
    assert "invalid or has already been used" in resp.json()["detail"]


def test_reset_password_success_and_reuse_prevention(client, db_session):
    """End-to-end reset password: consumes token, updates password hash, and disallows token reuse."""
    user = create_test_user(db_session)
    raw_token = f"single_use_secret_reset_token_{uuid.uuid4().hex}"
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

    record = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        is_consumed=False,
    )
    db_session.add(record)
    db_session.commit()

    new_password = "BrandNewSecurePassword2026!"
    response = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token,
            "new_password": new_password,
        },
    )
    assert response.status_code == 200
    assert "successfully" in response.json()["message"]

    # Verify user record updated with new bcrypt hash
    db_session.refresh(user)
    assert verify_password(new_password, user.hashed_password)
    assert not verify_password("OriginalPassword123!", user.hashed_password)

    # Verify token is marked as consumed in DB
    db_session.refresh(record)
    assert record.is_consumed is True

    # Attempting to reuse the same token must fail
    reuse_response = client.post(
        "/api/v1/auth/reset-password",
        json={
            "token": raw_token,
            "new_password": "AnotherAttemptPassword123!",
        },
    )
    assert reuse_response.status_code == 400
    assert "invalid or has already been used" in reuse_response.json()["detail"]

    # Verify user can log in with new password
    login_resp = client.post(
        "/api/v1/auth/login",
        json={
            "email": user.email,
            "password": new_password,
        },
    )
    assert login_resp.status_code == 200
    assert "access_token" in login_resp.json()
