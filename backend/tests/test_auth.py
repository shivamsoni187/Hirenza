"""Comprehensive tests for Placera authentication and RBAC authorization module.

Tests:
1. Registration (student, placement officer, legacy 'placement' normalization)
2. Single-transaction integrity (User and Profile creation)
3. Duplicate email rejection with HTTP 409
4. Password hashing security and omission of password hashes in responses
5. Validation rejections (invalid email, short password, unauthorized roles)
6. Login authentication (success, invalid password, non-existent email, inactive account)
7. Profile introspection (GET /api/v1/auth/me) with valid, missing, expired, and malformed tokens
8. Role-Based Access Control (RBAC) guards (require_student, require_placement_officer)
"""

from datetime import timedelta
import uuid
import pytest
from fastapi import APIRouter, Depends, status
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, verify_password
from app.db.session import SessionLocal
from app.main import app
from app.modules.auth.dependencies import (
    get_current_user,
    require_placement_officer,
    require_student,
)
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User

# Test RBAC router to verify authorization dependencies
rbac_router_for_testing = APIRouter(prefix="/test-rbac", tags=["Test RBAC"])


@rbac_router_for_testing.get("/student-area")
def student_area_endpoint(current_user: User = Depends(require_student)):
    return {"message": f"Welcome student {current_user.email}", "role": current_user.role}


@rbac_router_for_testing.get("/officer-area")
def officer_area_endpoint(current_user: User = Depends(require_placement_officer)):
    return {"message": f"Welcome officer {current_user.email}", "role": current_user.role}


app.include_router(rbac_router_for_testing)


@pytest.fixture
def db_session():
    """Provides an isolated database session for verifying persistence and cleanup."""
    session = SessionLocal()
    created_user_ids = []
    try:
        yield session, created_user_ids
    finally:
        if created_user_ids:
            for uid in created_user_ids:
                u = session.execute(select(User).where(User.id == uid)).scalar_one_or_none()
                if u:
                    session.delete(u)
            session.commit()
        session.close()


def make_valid_admission_number() -> str:
    import random
    return f"2024BTCS{random.randint(100, 999)}"


def test_register_student_success(client: TestClient, db_session):
    """Verify successful student registration provisions User and StudentProfile atomically."""
    session, created_user_ids = db_session
    unique_email = f"student_{uuid.uuid4().hex[:8]}@placera.edu"
    adm_no = make_valid_admission_number()
    payload = {
        "name": "Ananya Roy",
        "email": unique_email,
        "password": "StrongPassword123!",
        "role": "student",
        "admission_number": adm_no,
        "college": "National Institute of Technology",
        "department": "Computer Science & Engineering",
        "graduationYear": 2026,
    }

    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == status.HTTP_201_CREATED, response.text
    data = response.json()

    # Verify response structure and secrets withholding
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert "user" in data
    user_data = data["user"]
    assert user_data["email"] == unique_email
    assert user_data["role"] == "student"
    assert user_data["name"] == "Ananya Roy"
    assert user_data["college"] == "National Institute of Technology"
    assert user_data["department"] == "Computer Science & Engineering"
    assert user_data["graduationYear"] == 2026
    assert user_data["readinessScore"] == 0
    assert "password" not in user_data
    assert "hashed_password" not in user_data
    assert "password_hash" not in user_data

    # Verify single database transaction persisted both User and StudentProfile
    user_id = uuid.UUID(user_data["id"])
    created_user_ids.append(user_id)

    db_user = session.execute(
        select(User).where(User.id == user_id)
    ).scalar_one_or_none()
    assert db_user is not None
    assert db_user.email == unique_email
    assert db_user.role == "student"
    assert verify_password("StrongPassword123!", db_user.hashed_password)
    assert db_user.hashed_password != "StrongPassword123!"

    db_profile = session.execute(
        select(StudentProfile).where(StudentProfile.user_id == user_id)
    ).scalar_one_or_none()
    assert db_profile is not None
    assert db_profile.full_name == "Ananya Roy"
    assert db_profile.college == "National Institute of Technology"


def test_register_placement_officer_success(client: TestClient, db_session):
    """Verify successful placement officer registration provisions User and PlacementOfficerProfile."""
    session, created_user_ids = db_session
    unique_email = f"officer_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "Dr. Rajesh Verma",
        "email": unique_email,
        "password": "SecureOfficerPassword456!",
        "role": "placement_officer",
        "college": "National Institute of Technology",
        "department": "Placement and Career Advisory Cell",
    }

    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == status.HTTP_201_CREATED, response.text
    data = response.json()

    user_data = data["user"]
    assert user_data["email"] == unique_email
    assert user_data["role"] == "placement_officer"
    assert user_data["name"] == "Dr. Rajesh Verma"
    assert user_data["title"] == "Placement Officer"
    assert "hashed_password" not in user_data

    user_id = uuid.UUID(user_data["id"])
    created_user_ids.append(user_id)

    db_profile = session.execute(
        select(PlacementOfficerProfile).where(PlacementOfficerProfile.user_id == user_id)
    ).scalar_one_or_none()
    assert db_profile is not None
    assert db_profile.full_name == "Dr. Rajesh Verma"
    assert db_profile.title == "Placement Officer"


def test_register_legacy_placement_alias_normalization(client: TestClient, db_session):
    """Verify frontend legacy 'placement' role string is normalized to canonical 'placement_officer'."""
    session, created_user_ids = db_session
    unique_email = f"legacy_officer_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "Prof. S. Rao",
        "email": unique_email,
        "password": "LegacyPassword789!",
        "role": "placement",  # Legacy frontend alias
        "college": "Engineering College",
    }

    response = client.post("/api/v1/auth/register", json=payload)
    assert response.status_code == status.HTTP_201_CREATED, response.text
    data = response.json()

    assert data["user"]["role"] == "placement_officer"
    user_id = uuid.UUID(data["user"]["id"])
    created_user_ids.append(user_id)

    db_user = session.execute(select(User).where(User.id == user_id)).scalar_one_or_none()
    assert db_user.role == "placement_officer"


def test_register_duplicate_email_rejected_with_409(client: TestClient, db_session):
    """Verify attempting to register an existing email is rejected with HTTP 409 Conflict."""
    _, created_user_ids = db_session
    email = f"conflict_{uuid.uuid4().hex[:8]}@placera.edu"
    payload = {
        "name": "First User",
        "email": email,
        "password": "Password123!",
        "role": "student",
        "admission_number": make_valid_admission_number(),
    }

    res1 = client.post("/api/v1/auth/register", json=payload)
    assert res1.status_code == status.HTTP_201_CREATED
    created_user_ids.append(uuid.UUID(res1.json()["user"]["id"]))

    # Duplicate registration attempt with identical email (different case)
    duplicate_payload = {
        "name": "Duplicate User",
        "email": email.upper(),  # Test case-insensitive collision
        "password": "AnotherPassword456!",
        "role": "student",
        "admission_number": make_valid_admission_number(),
    }
    res2 = client.post("/api/v1/auth/register", json=duplicate_payload)
    assert res2.status_code == status.HTTP_409_CONFLICT
    assert "already exists" in res2.json()["detail"]


def test_register_validation_errors(client: TestClient):
    """Verify Pydantic input validation rejects malformed registration payloads."""
    # Invalid role rejection
    res_bad_role = client.post(
        "/api/v1/auth/register",
        json={"name": "Attacker", "email": "test@test.com", "password": "pass12345", "role": "admin"},
    )
    assert res_bad_role.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    # Password too short (< 6 chars)
    res_short_pw = client.post(
        "/api/v1/auth/register",
        json={"name": "Short Pw", "email": "short@test.com", "password": "123", "role": "student"},
    )
    assert res_short_pw.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY

    # Invalid email syntax
    res_bad_email = client.post(
        "/api/v1/auth/register",
        json={"name": "Bad Email", "email": "not-an-email", "password": "validpassword", "role": "student"},
    )
    assert res_bad_email.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY


def test_login_success(client: TestClient, db_session):
    """Verify authentication with valid credentials returns a signed JWT token and profile."""
    _, created_user_ids = db_session
    email = f"login_user_{uuid.uuid4().hex[:8]}@placera.edu"
    password = "CorrectHorseBatteryStaple1!"

    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Login Tester", "email": email, "password": password, "role": "student", "admission_number": make_valid_admission_number()},
    )
    assert reg_res.status_code == status.HTTP_201_CREATED
    created_user_ids.append(uuid.UUID(reg_res.json()["user"]["id"]))

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == status.HTTP_200_OK, login_res.text
    data = login_res.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["user"]["email"] == email
    assert data["user"]["name"] == "Login Tester"
    assert "hashed_password" not in data["user"]


def test_login_invalid_password_returns_401(client: TestClient, db_session):
    """Verify invalid password returns generic HTTP 401 Unauthorized."""
    _, created_user_ids = db_session
    email = f"bad_pw_{uuid.uuid4().hex[:8]}@placera.edu"
    password = "CorrectPassword123!"

    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "User", "email": email, "password": password, "role": "student", "admission_number": make_valid_admission_number()},
    )
    assert reg_res.status_code == status.HTTP_201_CREATED
    created_user_ids.append(uuid.UUID(reg_res.json()["user"]["id"]))

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": "WrongPassword999!"},
    )
    assert login_res.status_code == status.HTTP_401_UNAUTHORIZED
    assert login_res.json()["detail"] == "Invalid email or password"


def test_login_unknown_email_returns_401(client: TestClient):
    """Verify non-existent email returns generic HTTP 401 Unauthorized."""
    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": f"unknown_{uuid.uuid4().hex[:8]}@placera.edu", "password": "Password123!"},
    )
    assert login_res.status_code == status.HTTP_401_UNAUTHORIZED
    assert login_res.json()["detail"] == "Invalid email or password"


def test_login_inactive_user_rejected(client: TestClient, db_session):
    """Verify inactive user accounts are rejected upon login."""
    session, created_user_ids = db_session
    email = f"inactive_{uuid.uuid4().hex[:8]}@placera.edu"
    password = "Password123!"

    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Inactive User", "email": email, "password": password, "role": "student", "admission_number": make_valid_admission_number()},
    )
    assert reg_res.status_code == status.HTTP_201_CREATED
    user_id = uuid.UUID(reg_res.json()["user"]["id"])
    created_user_ids.append(user_id)

    # Deactivate user in database
    db_user = session.execute(select(User).where(User.id == user_id)).scalar_one()
    db_user.is_active = False
    session.commit()

    login_res = client.post(
        "/api/v1/auth/login",
        json={"email": email, "password": password},
    )
    assert login_res.status_code == status.HTTP_401_UNAUTHORIZED
    assert "inactive" in login_res.json()["detail"].lower()


def test_get_me_success(client: TestClient, db_session):
    """Verify GET /api/v1/auth/me returns the authenticated user's profile with valid bearer token."""
    _, created_user_ids = db_session
    email = f"me_test_{uuid.uuid4().hex[:8]}@placera.edu"
    password = "Password123!"

    reg_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Profile Owner", "email": email, "password": password, "role": "student", "admission_number": make_valid_admission_number()},
    )
    assert reg_res.status_code == status.HTTP_201_CREATED
    token = reg_res.json()["access_token"]
    user_id = uuid.UUID(reg_res.json()["user"]["id"])
    created_user_ids.append(user_id)

    me_res = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert me_res.status_code == status.HTTP_200_OK, me_res.text
    profile = me_res.json()
    assert profile["email"] == email
    assert profile["name"] == "Profile Owner"
    assert profile["role"] == "student"
    assert "hashed_password" not in profile


def test_get_me_unauthorized_cases(client: TestClient):
    """Verify GET /api/v1/auth/me rejects missing, malformed, and expired tokens with HTTP 401."""
    # 1. Missing Authorization header
    res_missing = client.get("/api/v1/auth/me")
    assert res_missing.status_code == status.HTTP_401_UNAUTHORIZED
    assert "WWW-Authenticate" in res_missing.headers

    # 2. Malformed token
    res_malformed = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer this-is-not-a-valid-jwt"},
    )
    assert res_malformed.status_code == status.HTTP_401_UNAUTHORIZED
    assert "invalid" in res_malformed.json()["detail"].lower()

    # 3. Expired token
    expired_token = create_access_token(
        data={"sub": str(uuid.uuid4()), "role": "student"},
        expires_delta=timedelta(seconds=-10),  # expired 10 seconds ago
    )
    res_expired = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )
    assert res_expired.status_code == status.HTTP_401_UNAUTHORIZED
    assert "expired" in res_expired.json()["detail"].lower()

    # 4. Valid token signature but non-existent user ID
    ghost_token = create_access_token(
        data={"sub": str(uuid.uuid4()), "role": "student"},
    )
    res_ghost = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {ghost_token}"},
    )
    assert res_ghost.status_code == status.HTTP_401_UNAUTHORIZED
    assert "no longer exists" in res_ghost.json()["detail"].lower()


def test_rbac_dependencies_enforce_role_isolation(client: TestClient, db_session):
    """Verify require_student and require_placement_officer enforce strict 403 Forbidden role boundaries."""
    _, created_user_ids = db_session

    # 1. Register a student
    student_email = f"rbac_student_{uuid.uuid4().hex[:8]}@placera.edu"
    s_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Student A", "email": student_email, "password": "Password123!", "role": "student", "admission_number": make_valid_admission_number()},
    )
    assert s_res.status_code == status.HTTP_201_CREATED
    student_token = s_res.json()["access_token"]
    created_user_ids.append(uuid.UUID(s_res.json()["user"]["id"]))

    # 2. Register a placement officer
    officer_email = f"rbac_officer_{uuid.uuid4().hex[:8]}@placera.edu"
    o_res = client.post(
        "/api/v1/auth/register",
        json={"name": "Officer B", "email": officer_email, "password": "Password123!", "role": "placement_officer"},
    )
    assert o_res.status_code == status.HTTP_201_CREATED
    officer_token = o_res.json()["access_token"]
    created_user_ids.append(uuid.UUID(o_res.json()["user"]["id"]))

    # Student accessing student-only endpoint -> 200 OK
    res1 = client.get("/test-rbac/student-area", headers={"Authorization": f"Bearer {student_token}"})
    assert res1.status_code == status.HTTP_200_OK
    assert res1.json()["role"] == "student"

    # Student attempting to access placement-officer endpoint -> 403 Forbidden
    res2 = client.get("/test-rbac/officer-area", headers={"Authorization": f"Bearer {student_token}"})
    assert res2.status_code == status.HTTP_403_FORBIDDEN
    assert "placement officer role privileges required" in res2.json()["detail"]

    # Officer accessing placement-officer endpoint -> 200 OK
    res3 = client.get("/test-rbac/officer-area", headers={"Authorization": f"Bearer {officer_token}"})
    assert res3.status_code == status.HTTP_200_OK
    assert res3.json()["role"] == "placement_officer"

    # Officer attempting to access student-only endpoint -> 403 Forbidden
    res4 = client.get("/test-rbac/student-area", headers={"Authorization": f"Bearer {officer_token}"})
    assert res4.status_code == status.HTTP_403_FORBIDDEN
    assert "student role privileges required" in res4.json()["detail"]
