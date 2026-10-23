"""Comprehensive integration and unit test suite for Student Progress and Learning Roadmap.

Tests:
1. Curriculum roadmap phases and topics retrieval with/without authentication.
2. Student topic completion progress toggling and persistence in student_topic_progress table.
3. 404 response for non-existent roadmap topic toggle.
4. Dynamic student readiness score calculation (40% ATS, 40% topics, 20% CGPA).
5. 401 unauthorized rejection for unauthenticated toggle requests.
6. RBAC enforcement: placement officer role rejected from student progress operations with 403.
"""

from datetime import datetime, timezone
from decimal import Decimal
import uuid
import pytest
from fastapi.testclient import TestClient

from app.core.security import create_access_token
from app.db.seed_roadmap import seed_roadmap
from app.db.session import SessionLocal
from app.modules.resumes.models import Resume
from app.modules.student_progress.models import (
    RoadmapPhase,
    RoadmapTopic,
    StudentTopicProgress,
)
from app.modules.student_progress.service import StudentProgressService
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


@pytest.fixture
def db_session():
    """Provides an isolated database session for testing."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def student_user(db_session):
    """Provisions a test student with profile and bearer auth token."""
    user = User(
        id=uuid.uuid4(),
        email=f"progress_student_{uuid.uuid4().hex[:8]}@placera.edu",
        hashed_password="hashed_pw_student",
        role="student",
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()

    profile = StudentProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        full_name="Student Progress Tester",
        college="Placera University",
        department="Computer Science & Engineering",
        graduation_year=2026,
        cgpa=Decimal("8.50"),
        target_role="Full Stack AI Engineer",
        readiness_score=0,
    )
    db_session.add(profile)
    db_session.commit()
    db_session.refresh(user)
    db_session.refresh(profile)

    token = create_access_token({"sub": str(user.id), "role": "student"})
    return {"user": user, "profile": profile, "token": token}


@pytest.fixture
def officer_user(db_session):
    """Provisions a test placement officer with profile and bearer auth token."""
    user = User(
        id=uuid.uuid4(),
        email=f"progress_officer_{uuid.uuid4().hex[:8]}@placera.edu",
        hashed_password="hashed_pw_officer",
        role="placement_officer",
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()

    profile = PlacementOfficerProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        full_name="Placement Officer Tester",
        college="Placera University",
        department="Training & Placement Cell",
        title="Head of Placements",
    )
    db_session.add(profile)
    db_session.commit()
    db_session.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": "placement_officer"})
    return {"user": user, "profile": profile, "token": token}


def test_get_roadmap_returns_all_phases_and_topics(client: TestClient, db_session):
    """Verifies that GET /api/v1/student-progress/roadmap and legacy /students/roadmap

    return the 4 curriculum phases and 12 total milestone topics.
    """
    seed_roadmap(db_session)

    res = client.get("/api/v1/student-progress/roadmap")
    assert res.status_code == 200, res.text
    phases = res.json()

    assert len(phases) == 4, f"Expected 4 phases, received {len(phases)}"
    assert phases[0]["phase_number"] == 1
    assert "Containerization" in phases[0]["title"]
    assert len(phases[0]["topics"]) == 3

    total_topics = sum(len(p["topics"]) for p in phases)
    assert total_topics == 12, f"Expected 12 total topics, received {total_topics}"

    for phase in phases:
        assert "id" in phase
        assert "completion_percentage" in phase
        assert phase["completion_percentage"] == 0.0
        for topic in phase["topics"]:
            assert "id" in topic
            assert "title" in topic
            assert "order_index" in topic
            assert topic["is_completed"] is False
            assert topic["completed_at"] is None

    # Test legacy students roadmap endpoint delegation
    res_legacy = client.get("/api/v1/students/roadmap")
    assert res_legacy.status_code == 200
    legacy_phases = res_legacy.json()
    assert len(legacy_phases) == 4
    assert legacy_phases[0]["title"] == phases[0]["title"]


def test_student_toggle_topic_completion_persists(
    client: TestClient, db_session, student_user
):
    """Verifies that a student can toggle a topic completion status and it persists to database."""
    seed_roadmap(db_session)
    topic = db_session.query(RoadmapTopic).order_by(RoadmapTopic.order_index).first()
    assert topic is not None

    headers = {"Authorization": f"Bearer {student_user['token']}"}

    # 1. Toggle topic to completed
    res_complete = client.post(
        f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
        headers=headers,
        json={"is_completed": True},
    )
    assert res_complete.status_code == 200, res_complete.text
    data = res_complete.json()
    assert data["topic_id"] == str(topic.id)
    assert data["student_id"] == str(student_user["user"].id)
    assert data["is_completed"] is True
    assert data["completed_at"] is not None

    # Verify directly in database
    db_progress = (
        db_session.query(StudentTopicProgress)
        .filter(
            StudentTopicProgress.student_id == student_user["user"].id,
            StudentTopicProgress.topic_id == topic.id,
        )
        .first()
    )
    assert db_progress is not None
    assert db_progress.is_completed is True
    assert db_progress.completed_at is not None

    # 2. Verify authenticated roadmap reflects completed topic and calculated phase percentage
    res_roadmap = client.get("/api/v1/student-progress/roadmap", headers=headers)
    assert res_roadmap.status_code == 200
    phases = res_roadmap.json()

    target_phase = next(p for p in phases if p["id"] == str(topic.phase_id))
    assert target_phase["completion_percentage"] > 0.0

    target_topic = next(t for t in target_phase["topics"] if t["id"] == str(topic.id))
    assert target_topic["is_completed"] is True
    assert target_topic["completed_at"] is not None

    # 3. Toggle back to not completed
    res_uncomplete = client.post(
        f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
        headers=headers,
        json={"is_completed": False},
    )
    assert res_uncomplete.status_code == 200
    data_un = res_uncomplete.json()
    assert data_un["is_completed"] is False
    assert data_un["completed_at"] is None

    db_session.refresh(db_progress)
    assert db_progress.is_completed is False
    assert db_progress.completed_at is None


def test_toggle_topic_nonexistent_returns_404(
    client: TestClient, db_session, student_user
):
    """Verifies that attempting to toggle a non-existent topic returns HTTP 404."""
    non_existent_topic_id = uuid.uuid4()
    headers = {"Authorization": f"Bearer {student_user['token']}"}

    res = client.post(
        f"/api/v1/student-progress/roadmap/topics/{non_existent_topic_id}/toggle",
        headers=headers,
        json={"is_completed": True},
    )
    assert res.status_code == 404
    assert "not found" in res.json()["detail"].lower()


def test_readiness_score_computation(client: TestClient, db_session, student_user):
    """Verifies dynamic readiness score calculation with 40% ATS, 40% topics, 20% CGPA weights."""
    seed_roadmap(db_session)

    student_id = student_user["user"].id
    profile = student_user["profile"]

    # Student CGPA is 8.50 -> normalized CGPA component = 8.5 * 10 = 85 -> 85 * 0.20 = 17.0
    # Add an active resume with ATS score = 80 -> ATS component = 80 * 0.40 = 32.0
    resume = Resume(
        id=uuid.uuid4(),
        student_id=student_id,
        file_name="student_test_resume.pdf",
        storage_key=f"resumes/{uuid.uuid4()}.pdf",
        file_size_bytes=4096,
        mime_type="application/pdf",
        parse_status="PARSED",
        ats_score=80,
    )
    db_session.add(resume)
    db_session.commit()

    profile.active_resume_id = resume.id
    db_session.commit()

    # Mark 6 out of 12 topics completed -> 50% topic completion -> 50 * 0.40 = 20.0
    all_topics = db_session.query(RoadmapTopic).order_by(RoadmapTopic.order_index).all()
    for topic in all_topics[:6]:
        prog = StudentTopicProgress(
            id=uuid.uuid4(),
            student_id=student_id,
            topic_id=topic.id,
            is_completed=True,
            completed_at=datetime.now(timezone.utc),
        )
        db_session.add(prog)
    db_session.commit()

    # Total expected score = round(32.0 + 20.0 + 17.0) = 69
    headers = {"Authorization": f"Bearer {student_user['token']}"}
    res = client.get("/api/v1/student-progress/readiness", headers=headers)
    assert res.status_code == 200, res.text
    data = res.json()

    assert data["readiness_score"] == 69
    assert data["completed_topics_count"] == 6
    assert data["total_topics_count"] == 12
    assert data["ats_score"] == 80
    assert data["cgpa"] == 8.5

    # Verify student_profiles.readiness_score in DB is updated
    db_session.refresh(profile)
    assert profile.readiness_score == 69


def test_unauthenticated_toggle_returns_401(client: TestClient, db_session):
    """Verifies that unauthenticated topic toggle attempts are rejected with HTTP 401."""
    seed_roadmap(db_session)
    topic = db_session.query(RoadmapTopic).first()
    assert topic is not None

    res = client.post(
        f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
        json={"is_completed": True},
    )
    assert res.status_code == 401


def test_officer_cannot_toggle_topic_progress_returns_403(
    client: TestClient, db_session, officer_user
):
    """Verifies that non-student roles (placement officer) are forbidden from toggling student topics."""
    seed_roadmap(db_session)
    topic = db_session.query(RoadmapTopic).first()
    assert topic is not None

    headers = {"Authorization": f"Bearer {officer_user['token']}"}
    res = client.post(
        f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
        headers=headers,
        json={"is_completed": True},
    )
    assert res.status_code == 403
    assert "student role privileges required" in res.json()["detail"].lower()


def test_officer_cannot_access_readiness_returns_403(
    client: TestClient, officer_user
):
    """Verifies that non-student roles are forbidden from accessing student readiness calculation."""
    headers = {"Authorization": f"Bearer {officer_user['token']}"}
    res = client.get("/api/v1/student-progress/readiness", headers=headers)
    assert res.status_code == 403


def test_unauthenticated_readiness_returns_401(client: TestClient):
    """Verifies that unauthenticated readiness access returns HTTP 401."""
    res = client.get("/api/v1/student-progress/readiness")
    assert res.status_code == 401


def test_two_students_isolated_topic_progress(
    client: TestClient, db_session, student_user
):
    """Verifies that progress of Student A is completely isolated and never visible to Student B."""
    seed_roadmap(db_session)
    topic = db_session.query(RoadmapTopic).first()
    assert topic is not None

    # Provision Student B
    user_b = User(
        id=uuid.uuid4(),
        email=f"progress_student_b_{uuid.uuid4().hex[:8]}@placera.edu",
        hashed_password="hashed_pw_student",
        role="student",
        is_active=True,
    )
    db_session.add(user_b)
    db_session.flush()

    profile_b = StudentProfile(
        id=uuid.uuid4(),
        user_id=user_b.id,
        full_name="Student B Isolation Tester",
        college="Placera University",
        department="Information Technology",
        graduation_year=2026,
        cgpa=Decimal("9.00"),
        readiness_score=0,
    )
    db_session.add(profile_b)
    db_session.commit()

    token_b = create_access_token({"sub": str(user_b.id), "role": "student"})

    # Student A toggles topic to complete
    client.post(
        f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
        headers={"Authorization": f"Bearer {student_user['token']}"},
        json={"is_completed": True},
    )

    # Student B views roadmap -> topic must NOT be completed for Student B
    res_b = client.get(
        "/api/v1/student-progress/roadmap",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert res_b.status_code == 200
    phases_b = res_b.json()
    target_topic_b = next(
        t for p in phases_b for t in p["topics"] if t["id"] == str(topic.id)
    )
    assert target_topic_b["is_completed"] is False
    assert target_topic_b["completed_at"] is None

    # Student B readiness -> completed_topics_count must be 0
    readiness_b = client.get(
        "/api/v1/student-progress/readiness",
        headers={"Authorization": f"Bearer {token_b}"},
    )
    assert readiness_b.status_code == 200
    assert readiness_b.json()["completed_topics_count"] == 0

    # Student A readiness -> completed_topics_count must be 1
    readiness_a = client.get(
        "/api/v1/student-progress/readiness",
        headers={"Authorization": f"Bearer {student_user['token']}"},
    )
    assert readiness_a.status_code == 200
    assert readiness_a.json()["completed_topics_count"] == 1


def test_toggle_topic_malformed_uuid_returns_422(
    client: TestClient, student_user
):
    """Verifies that submitting a non-UUID string in topic path parameter returns HTTP 422."""
    headers = {"Authorization": f"Bearer {student_user['token']}"}
    res = client.post(
        "/api/v1/student-progress/roadmap/topics/not-a-valid-uuid/toggle",
        headers=headers,
        json={"is_completed": True},
    )
    assert res.status_code == 422


def test_toggle_topic_invalid_payload_returns_422(
    client: TestClient, db_session, student_user
):
    """Verifies that submitting non-boolean is_completed payload returns HTTP 422."""
    seed_roadmap(db_session)
    topic = db_session.query(RoadmapTopic).first()
    assert topic is not None

    headers = {"Authorization": f"Bearer {student_user['token']}"}
    res = client.post(
        f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
        headers=headers,
        json={"is_completed": "not_a_boolean"},
    )
    assert res.status_code == 422


def test_readiness_score_with_missing_resume_and_cgpa(
    client: TestClient, db_session
):
    """Verifies readiness calculation when student has no uploaded resume and no CGPA."""
    seed_roadmap(db_session)

    user = User(
        id=uuid.uuid4(),
        email=f"blank_student_{uuid.uuid4().hex[:8]}@placera.edu",
        hashed_password="hashed_pw_student",
        role="student",
        is_active=True,
    )
    db_session.add(user)
    db_session.flush()

    profile = StudentProfile(
        id=uuid.uuid4(),
        user_id=user.id,
        full_name="Blank Student Profile",
        college="Placera University",
        department="Civil Engineering",
        graduation_year=2027,
        cgpa=None,
        active_resume_id=None,
        readiness_score=0,
    )
    db_session.add(profile)
    db_session.commit()

    token = create_access_token({"sub": str(user.id), "role": "student"})
    res = client.get(
        "/api/v1/student-progress/readiness",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["ats_score"] is None
    assert data["cgpa"] is None
    assert data["completed_topics_count"] == 0
    assert data["total_topics_count"] == 12
    assert data["readiness_score"] == 0


def test_repeated_topic_toggle_idempotency_single_record(
    client: TestClient, db_session, student_user
):
    """Verifies that toggling the same topic multiple times updates the existing record rather than duplicating."""
    seed_roadmap(db_session)
    topic = db_session.query(RoadmapTopic).first()
    assert topic is not None

    headers = {"Authorization": f"Bearer {student_user['token']}"}

    # Toggle True three times
    for _ in range(3):
        res = client.post(
            f"/api/v1/student-progress/roadmap/topics/{topic.id}/toggle",
            headers=headers,
            json={"is_completed": True},
        )
        assert res.status_code == 200

    count = (
        db_session.query(StudentTopicProgress)
        .filter(
            StudentTopicProgress.student_id == student_user["user"].id,
            StudentTopicProgress.topic_id == topic.id,
        )
        .count()
    )
    assert count == 1, f"Expected 1 record, found {count}"
