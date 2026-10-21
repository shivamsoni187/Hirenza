"""Unit, integration, and security tests for Placera Notifications System."""

from datetime import date, datetime, timedelta, timezone
import uuid
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.security import create_access_token, get_password_hash
from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.modules.applications.models import Application
from app.modules.applications.schemas import ApplicationStatusUpdate
from app.modules.applications.service import ApplicationService
from app.modules.jobs.models import JobDrive
from app.modules.jobs.schemas import JobDriveCreate
from app.modules.jobs.service import JobService
from app.modules.notifications.models import Notification
from app.modules.notifications.service import NotificationService
from app.modules.resumes.models import Resume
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


def make_user(db_session, role="student", email=None):
    uid = uuid.uuid4()
    user_email = email or f"{role}.{uid.hex[:8]}@placera.edu"
    user = User(
        id=uid,
        email=user_email,
        hashed_password=get_password_hash("Pass123!"),
        role=role,
        is_active=True,
        is_verified=True,
    )
    db_session.add(user)
    db_session.flush()

    if role == "student":
        profile = StudentProfile(
            user_id=uid,
            full_name=f"Student {uid.hex[:4]}",
            college="Engineering College",
            department="Computer Science",
            graduation_year=2026,
            readiness_score=85,
        )
        db_session.add(profile)
    else:
        profile = PlacementOfficerProfile(
            user_id=uid,
            full_name=f"Officer {uid.hex[:4]}",
            college="Engineering College",
            department="TPO",
            title="TPO Head",
        )
        db_session.add(profile)

    db_session.commit()
    db_session.refresh(user)
    token = create_access_token(data={"sub": str(user.id), "role": user.role, "email": user.email})
    return user, token


def test_notifications_unauthenticated_returns_401(client):
    """Anonymous requests to notification endpoints are strictly rejected with 401."""
    assert client.get("/api/v1/notifications").status_code == 401
    assert client.get("/api/v1/notifications/unread-count").status_code == 401
    assert client.patch(f"/api/v1/notifications/{uuid.uuid4()}/read").status_code == 401
    assert client.patch("/api/v1/notifications/read-all").status_code == 401


def test_notifications_user_isolation(client, db_session):
    """User A cannot see or mark User B's notifications."""
    user_a, token_a = make_user(db_session, "student")
    user_b, token_b = make_user(db_session, "student")

    # Create notifications for user B
    notif_b = NotificationService.create_notification(
        db=db_session,
        user_id=user_b.id,
        type="SYSTEM",
        title="Private message for User B",
        message="Only user B should see this.",
    )

    # User A requests their notifications -> should be empty
    headers_a = {"Authorization": f"Bearer {token_a}"}
    resp_a = client.get("/api/v1/notifications", headers=headers_a)
    assert resp_a.status_code == 200
    assert resp_a.json()["total"] == 0
    assert resp_a.json()["unread_count"] == 0
    assert len(resp_a.json()["items"]) == 0

    # User A attempts to mark User B's notification as read -> 404 Not Found (does not leak existence)
    resp_tamper = client.patch(f"/api/v1/notifications/{notif_b.id}/read", headers=headers_a)
    assert resp_tamper.status_code == 404

    # User B requests notifications -> sees their notification
    headers_b = {"Authorization": f"Bearer {token_b}"}
    resp_b = client.get("/api/v1/notifications", headers=headers_b)
    assert resp_b.status_code == 200
    assert resp_b.json()["total"] == 1
    assert resp_b.json()["unread_count"] == 1
    assert resp_b.json()["items"][0]["title"] == "Private message for User B"


def test_notifications_read_and_read_all(client, db_session):
    """Mark-one and mark-all update database state and persist across requests."""
    user, token = make_user(db_session, "student")
    headers = {"Authorization": f"Bearer {token}"}

    n1 = NotificationService.create_notification(
        db=db_session,
        user_id=user.id,
        type="JOB",
        title="Notice 1",
        message="Job update 1",
    )
    n2 = NotificationService.create_notification(
        db=db_session,
        user_id=user.id,
        type="RESUME",
        title="Notice 2",
        message="Resume update 2",
    )

    # Verify unread count is 2
    count_resp = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_resp.status_code == 200
    assert count_resp.json()["unread_count"] == 2

    # Mark n1 as read
    read_resp = client.patch(f"/api/v1/notifications/{n1.id}/read", headers=headers)
    assert read_resp.status_code == 200
    assert read_resp.json()["is_read"] is True
    assert read_resp.json()["read_at"] is not None

    # Unread count is now 1
    count_resp = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_resp.json()["unread_count"] == 1

    # Mark all as read
    read_all_resp = client.patch("/api/v1/notifications/read-all", headers=headers)
    assert read_all_resp.status_code == 200
    assert read_all_resp.json()["marked_count"] == 1

    # Unread count is now 0
    count_resp = client.get("/api/v1/notifications/unread-count", headers=headers)
    assert count_resp.json()["unread_count"] == 0


def test_real_application_events_create_persistent_notifications(client, db_session):
    """Real business events trigger notifications in DB: job creation, application submission, status change."""
    officer, officer_token = make_user(db_session, "placement_officer")
    student, student_token = make_user(db_session, "student")

    # 1. Placement officer creates a job drive -> notifies student
    job_payload = JobDriveCreate(
        title="Full Stack Engineer",
        company="InnoTech Systems",
        location="Bengaluru",
        employment_type="Full-time",
        category="Software Development",
        salary_range="₹14 - ₹20 LPA",
        min_cgpa=7.0,
        deadline=datetime.now(timezone.utc).date() + timedelta(days=14),
        skills_required=["Python", "React"],
        description="Core product team development.",
    )
    job = JobService.create_job(db=db_session, officer_id=officer.id, payload=job_payload)

    # Check student received JOB_DRIVE_ANNOUNCED notification
    student_headers = {"Authorization": f"Bearer {student_token}"}
    notifs_resp = client.get("/api/v1/notifications", headers=student_headers)
    assert notifs_resp.status_code == 200
    job_notif = next((n for n in notifs_resp.json()["items"] if n["type"] == "JOB_DRIVE_ANNOUNCED"), None)
    assert job_notif is not None
    assert "InnoTech Systems" in job_notif["title"]

    # 2. Student applies to job drive -> receives APPLICATION_SUBMITTED notification
    # Create resume for student
    resume = Resume(
        id=uuid.uuid4(),
        student_id=student.id,
        file_name="StudentResume.pdf",
        storage_key="resumes/student.pdf",
        file_size_bytes=2048,
        parse_status="PARSED",
        extracted_skills=["Python", "React"],
        ats_score=88,
    )
    db_session.add(resume)
    student.student_profile.active_resume_id = resume.id
    db_session.commit()

    from app.modules.applications.schemas import ApplicationCreate
    app_read = ApplicationService.apply_to_job(
        db=db_session,
        student_user=student,
        payload=ApplicationCreate(job_id=job.id, resume_id=resume.id),
    )

    notifs_resp = client.get("/api/v1/notifications", headers=student_headers)
    app_notif = next((n for n in notifs_resp.json()["items"] if n["type"] == "APPLICATION_SUBMITTED"), None)
    assert app_notif is not None
    assert "Application Submitted" in app_notif["title"]

    # 3. Officer updates status to SHORTLISTED -> student receives APPLICATION_STATUS_UPDATED notification
    ApplicationService.update_application_status(
        db=db_session,
        application_id=app_read.id,
        payload=ApplicationStatusUpdate(status="SHORTLISTED", officer_notes="Excellent skill match."),
        current_user=officer,
    )

    notifs_resp = client.get("/api/v1/notifications", headers=student_headers)
    status_notif = next((n for n in notifs_resp.json()["items"] if n["type"] == "APPLICATION_STATUS_UPDATED"), None)
    assert status_notif is not None
    assert "InnoTech Systems" in status_notif["title"]
    assert "SHORTLISTED" in status_notif["message"]
