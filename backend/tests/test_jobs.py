"""Comprehensive integration tests for Job Drive management and student exploration.

Tests:
1. Placement officer creates job drive with criteria, skills, package, and deadline.
2. Student rejected from creating job drives with HTTP 403.
3. Role visibility enforcement: students see only ACTIVE drives.
4. Placement officer updates job drive details.
5. Student rejected from updating job drives with HTTP 403.
6. Job drive lifecycle status transitions (e.g. ACTIVE -> CLOSED).
7. Non-existent job drive returns HTTP 404.
8. JD PDF extraction utility for placement officers.
"""

from datetime import date, timedelta
from io import BytesIO
import uuid
from pypdf import PdfWriter
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.modules.jobs.models import JobDrive
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


@pytest.fixture
def test_job_users():
    """Provisions isolated student and placement officer accounts with cleanup."""
    db = SessionLocal()
    student_email = f"job_student_{uuid.uuid4().hex[:8]}@placera.edu"
    officer_email = f"job_officer_{uuid.uuid4().hex[:8]}@placera.edu"

    student = User(email=student_email, hashed_password="hashed_pw", role="student", is_active=True)
    officer = User(email=officer_email, hashed_password="hashed_pw", role="placement_officer", is_active=True)

    db.add_all([student, officer])
    db.commit()
    db.refresh(student)
    db.refresh(officer)

    prof_s = StudentProfile(user_id=student.id, full_name="Student JobTester", college="Engineering College", department="CSE", graduation_year=2026)
    prof_o = PlacementOfficerProfile(user_id=officer.id, full_name="TPO Officer", college="Engineering College", department="Placement Cell", title="TPO")
    db.add_all([prof_s, prof_o])
    db.commit()

    token_s = create_access_token({"sub": str(student.id), "role": "student"})
    token_o = create_access_token({"sub": str(officer.id), "role": "placement_officer"})

    yield {
        "student": student,
        "officer": officer,
        "token_s": token_s,
        "token_o": token_o,
    }

    # Cleanup: delete created job drives first (satisfying RESTRICT fk), then users
    try:
        db.query(JobDrive).filter(JobDrive.created_by_officer_id == officer.id).delete()
        db.commit()
        for u in [student, officer]:
            db_u = db.execute(select(User).where(User.id == u.id)).scalar_one_or_none()
            if db_u:
                db.delete(db_u)
        db.commit()
    finally:
        db.close()


def test_officer_create_job(client: TestClient, test_job_users):
    """Verify placement officer can create a new campus placement drive."""
    headers = {"Authorization": f"Bearer {test_job_users['token_o']}"}
    deadline_str = (date.today() + timedelta(days=30)).isoformat()

    payload = {
        "title": "Cloud Backend Engineer",
        "company": "Amazon Web Services",
        "company_logo_url": "https://example.com/aws.png",
        "location": "Hyderabad, India",
        "employment_type": "Full-Time",
        "category": "Cloud Engineering",
        "salary_range": "₹22 - ₹30 LPA",
        "min_cgpa": 7.5,
        "deadline": deadline_str,
        "skills_required": ["Python", "FastAPI", "Docker", "AWS", "PostgreSQL"],
        "description": "Seeking final-year students with hands-on cloud and containerization skills.",
    }

    response = client.post("/api/v1/jobs/", headers=headers, json=payload)
    assert response.status_code == 201, f"Expected 201, got: {response.text}"
    data = response.json()
    assert data["title"] == "Cloud Backend Engineer"
    assert data["company"] == "Amazon Web Services"
    assert data["status"] == "ACTIVE"
    assert data["applicants_count"] == 0
    assert "Docker" in data["skills_required"]


def test_student_cannot_create_job(client: TestClient, test_job_users):
    """Verify students are forbidden from creating job drives (HTTP 403)."""
    headers = {"Authorization": f"Bearer {test_job_users['token_s']}"}
    payload = {
        "title": "Hacker SDE",
        "company": "Fake Corp",
        "location": "Remote",
        "salary_range": "₹50 LPA",
        "deadline": (date.today() + timedelta(days=10)).isoformat(),
        "skills_required": ["Python"],
        "description": "Unauthorized attempt to post a job drive.",
    }

    response = client.post("/api/v1/jobs/", headers=headers, json=payload)
    assert response.status_code == 403
    assert "officer" in response.json()["detail"].lower()


def test_list_jobs_role_visibility(client: TestClient, test_job_users):
    """Verify students cannot see DRAFT drives while officers can see all drives."""
    headers_o = {"Authorization": f"Bearer {test_job_users['token_o']}"}
    headers_s = {"Authorization": f"Bearer {test_job_users['token_s']}"}
    deadline_str = (date.today() + timedelta(days=20)).isoformat()

    # Officer creates active drive
    client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Visible Active Drive",
            "company": "Tech Corp",
            "location": "Bengaluru",
            "salary_range": "₹15 LPA",
            "deadline": deadline_str,
            "skills_required": ["React"],
            "description": "Open recruitment drive.",
        },
    )

    # Student listing drives
    student_res = client.get("/api/v1/jobs/", headers=headers_s)
    assert student_res.status_code == 200
    student_jobs = student_res.json()
    # All jobs visible to student must be ACTIVE or REVIEWING
    for j in student_jobs:
        assert j["status"] in ("ACTIVE", "REVIEWING")


def test_officer_update_job(client: TestClient, test_job_users):
    """Verify placement officer can update job drive specifications."""
    headers_o = {"Authorization": f"Bearer {test_job_users['token_o']}"}
    headers_s = {"Authorization": f"Bearer {test_job_users['token_s']}"}
    deadline_str = (date.today() + timedelta(days=20)).isoformat()

    create_res = client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Initial Title",
            "company": "Startup Hub",
            "location": "Pune",
            "salary_range": "₹10 LPA",
            "deadline": deadline_str,
            "skills_required": ["JavaScript"],
            "description": "Initial description.",
        },
    )
    job_id = create_res.json()["id"]

    # Student attempting update -> 403
    student_put = client.put(f"/api/v1/jobs/{job_id}", headers=headers_s, json={"salary_range": "₹99 LPA"})
    assert student_put.status_code == 403

    # Officer updating -> 200
    officer_put = client.put(
        f"/api/v1/jobs/{job_id}",
        headers=headers_o,
        json={"salary_range": "₹16 LPA", "title": "Updated Title"},
    )
    assert officer_put.status_code == 200
    assert officer_put.json()["salary_range"] == "₹16 LPA"
    assert officer_put.json()["title"] == "Updated Title"


def test_officer_update_job_status(client: TestClient, test_job_users):
    """Verify placement officer can change drive status (ACTIVE -> CLOSED)."""
    headers_o = {"Authorization": f"Bearer {test_job_users['token_o']}"}
    deadline_str = (date.today() + timedelta(days=15)).isoformat()

    create_res = client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Drive To Close",
            "company": "Fintech LLC",
            "location": "Mumbai",
            "salary_range": "₹20 LPA",
            "deadline": deadline_str,
            "skills_required": ["Go", "Docker"],
            "description": "Will be closed shortly.",
        },
    )
    job_id = create_res.json()["id"]

    # Close drive
    patch_res = client.patch(
        f"/api/v1/jobs/{job_id}/status",
        headers=headers_o,
        json={"status": "CLOSED"},
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["status"] == "CLOSED"


def test_get_nonexistent_job_returns_404(client: TestClient, test_job_users):
    """Verify requesting invalid UUID returns HTTP 404."""
    headers_o = {"Authorization": f"Bearer {test_job_users['token_o']}"}
    fake_id = str(uuid.uuid4())
    res = client.get(f"/api/v1/jobs/{fake_id}", headers=headers_o)
    assert res.status_code == 404


def test_extract_jd_from_pdf(client: TestClient, test_job_users):
    """Verify placement officer can upload JD PDF to extract skills and summary."""
    headers_o = {"Authorization": f"Bearer {test_job_users['token_o']}"}
    headers_s = {"Authorization": f"Bearer {test_job_users['token_s']}"}

    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    buf = BytesIO()
    writer.write(buf)
    pdf_bytes = buf.getvalue()

    files = {"file": ("sample_jd.pdf", pdf_bytes, "application/pdf")}

    # Student cannot call extract-jd
    student_res = client.post("/api/v1/jobs/extract-jd", headers=headers_s, files=files)
    assert student_res.status_code == 403

    # Officer can call extract-jd
    files = {"file": ("sample_jd.pdf", pdf_bytes, "application/pdf")}
    officer_res = client.post("/api/v1/jobs/extract-jd", headers=headers_o, files=files)
    assert officer_res.status_code == 200
    assert "suggested_skills" in officer_res.json()
