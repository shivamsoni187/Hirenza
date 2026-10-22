"""Comprehensive integration tests for Student Application Workflow and Authorization.

Tests:
1. Student applies to an eligible, active job drive with their active resume.
2. Duplicate application to the same job drive rejected with HTTP 409 Conflict.
3. Application to closed or inactive drive rejected with HTTP 400.
4. Application rejected when student has no uploaded resume (HTTP 400).
5. Student retrieves their submitted applications via GET /api/v1/applications/my.
6. Placement officer retrieves all student applications for a drive via GET /api/v1/applications/job/{id}.
7. Ownership access control: Student B cannot view Student A's application (HTTP 403).
"""

from datetime import date, timedelta
from io import BytesIO
import uuid
import docx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.modules.applications.models import Application
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


def create_sample_docx(text_content: str) -> bytes:
    doc = docx.Document()
    doc.add_paragraph("Aarav Sharma")
    doc.add_paragraph(text_content)
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


@pytest.fixture
def app_test_users():
    """Provisions isolated students and placement officer accounts with cleanup."""
    db = SessionLocal()
    student_a_email = f"app_student_a_{uuid.uuid4().hex[:8]}@placera.edu"
    student_b_email = f"app_student_b_{uuid.uuid4().hex[:8]}@placera.edu"
    student_no_resume_email = f"app_student_c_{uuid.uuid4().hex[:8]}@placera.edu"
    officer_email = f"app_officer_{uuid.uuid4().hex[:8]}@placera.edu"

    student_a = User(email=student_a_email, hashed_password="hashed_pw", role="student", is_active=True)
    student_b = User(email=student_b_email, hashed_password="hashed_pw", role="student", is_active=True)
    student_no_resume = User(email=student_no_resume_email, hashed_password="hashed_pw", role="student", is_active=True)
    officer = User(email=officer_email, hashed_password="hashed_pw", role="placement_officer", is_active=True)

    db.add_all([student_a, student_b, student_no_resume, officer])
    db.commit()
    for u in [student_a, student_b, student_no_resume, officer]:
        db.refresh(u)

    prof_a = StudentProfile(user_id=student_a.id, full_name="Student Alpha", college="Engineering College", department="CSE", graduation_year=2026, readiness_score=92)
    prof_b = StudentProfile(user_id=student_b.id, full_name="Student Beta", college="Engineering College", department="IT", graduation_year=2026, readiness_score=85)
    prof_c = StudentProfile(user_id=student_no_resume.id, full_name="Student Gamma", college="Engineering College", department="ECE", graduation_year=2026, readiness_score=0)
    prof_o = PlacementOfficerProfile(user_id=officer.id, full_name="Officer Sharma", college="Engineering College", department="Placement Cell", title="TPO")
    db.add_all([prof_a, prof_b, prof_c, prof_o])
    db.commit()

    token_a = create_access_token({"sub": str(student_a.id), "role": "student"})
    token_b = create_access_token({"sub": str(student_b.id), "role": "student"})
    token_c = create_access_token({"sub": str(student_no_resume.id), "role": "student"})
    token_o = create_access_token({"sub": str(officer.id), "role": "placement_officer"})

    yield {
        "student_a": student_a,
        "student_b": student_b,
        "student_c": student_no_resume,
        "officer": officer,
        "token_a": token_a,
        "token_b": token_b,
        "token_c": token_c,
        "token_o": token_o,
    }

    # Cleanup: delete applications and job drives first to satisfy RESTRICT foreign keys
    try:
        db.query(Application).filter(Application.student_id.in_([student_a.id, student_b.id, student_no_resume.id])).delete()
        db.query(JobDrive).filter(JobDrive.created_by_officer_id == officer.id).delete()
        db.commit()
        for u in [student_a, student_b, student_no_resume, officer]:
            db_u = db.execute(select(User).where(User.id == u.id)).scalar_one_or_none()
            if db_u:
                db.delete(db_u)
        db.commit()
    finally:
        db.close()


def test_student_apply_to_job_flow(client: TestClient, app_test_users):
    """Verify student uploads resume, applies to active drive, duplicate prevented, and retrieved."""
    headers_a = {"Authorization": f"Bearer {app_test_users['token_a']}"}
    headers_o = {"Authorization": f"Bearer {app_test_users['token_o']}"}
    deadline_str = (date.today() + timedelta(days=25)).isoformat()

    # 1. Student A uploads resume
    docx_bytes = create_sample_docx("Python, FastAPI, React, Docker")
    files = {"file": ("student_a_resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
    res_upload = client.post("/api/v1/resumes/upload", headers=headers_a, files=files)
    assert res_upload.status_code == 201
    resume_id = res_upload.json()["resume"]["id"]

    # 2. Officer posts active drive
    res_job = client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Full Stack AI Engineer",
            "company": "NeuralMatrix",
            "location": "Bengaluru",
            "salary_range": "₹20 - ₹28 LPA",
            "deadline": deadline_str,
            "skills_required": ["Python", "FastAPI", "React"],
            "description": "Recruiting full stack AI developers.",
        },
    )
    assert res_job.status_code == 201
    job_id = res_job.json()["id"]

    # 3. Student A applies to the job
    apply_payload = {"job_id": job_id, "resume_id": resume_id}
    res_apply = client.post("/api/v1/applications/apply", headers=headers_a, json=apply_payload)
    assert res_apply.status_code == 201, f"Expected 201, got: {res_apply.text}"
    app_data = res_apply.json()
    assert app_data["status"] == "APPLIED"
    assert app_data["job_id"] == job_id
    assert app_data["job_title"] == "Full Stack AI Engineer"
    assert app_data["company"] == "NeuralMatrix"
    assert app_data["student_name"] == "Student Alpha"
    assert app_data["match_score_snapshot"] is not None
    application_id = app_data["id"]

    # 4. Duplicate application rejected with HTTP 409
    res_duplicate = client.post("/api/v1/applications/apply", headers=headers_a, json=apply_payload)
    assert res_duplicate.status_code == 409
    assert "already submitted" in res_duplicate.json()["detail"].lower()

    # 5. Student A lists their submitted applications
    res_my_apps = client.get("/api/v1/applications/my", headers=headers_a)
    assert res_my_apps.status_code == 200
    my_list = res_my_apps.json()
    assert len(my_list) >= 1
    assert any(a["id"] == application_id for a in my_list)

    # 6. Officer inspects job drive applicants
    res_officer_apps = client.get(f"/api/v1/applications/job/{job_id}", headers=headers_o)
    assert res_officer_apps.status_code == 200
    officer_list = res_officer_apps.json()
    assert any(a["id"] == application_id for a in officer_list)


def test_apply_to_closed_drive_rejected(client: TestClient, app_test_users):
    """Verify applying to a closed drive returns HTTP 400."""
    headers_a = {"Authorization": f"Bearer {app_test_users['token_a']}"}
    headers_o = {"Authorization": f"Bearer {app_test_users['token_o']}"}
    deadline_str = (date.today() + timedelta(days=25)).isoformat()

    # Upload resume for Student A
    docx_bytes = create_sample_docx("Python, FastAPI")
    files = {"file": ("test_resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
    client.post("/api/v1/resumes/upload", headers=headers_a, files=files)

    # Officer creates drive and closes it
    res_job = client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Closed Recruitment Drive",
            "company": "Legacy Systems",
            "location": "Pune",
            "salary_range": "₹12 LPA",
            "deadline": deadline_str,
            "skills_required": ["Java"],
            "description": "Drive closed.",
        },
    )
    job_id = res_job.json()["id"]
    client.patch(f"/api/v1/jobs/{job_id}/status", headers=headers_o, json={"status": "CLOSED"})

    # Student attempts to apply
    res_apply = client.post("/api/v1/applications/apply", headers=headers_a, json={"job_id": job_id})
    assert res_apply.status_code == 400
    assert "not accepting applications" in res_apply.json()["detail"].lower()


def test_student_without_resume_rejected(client: TestClient, app_test_users):
    """Verify student with no resume cannot apply (HTTP 400)."""
    headers_c = {"Authorization": f"Bearer {app_test_users['token_c']}"}
    headers_o = {"Authorization": f"Bearer {app_test_users['token_o']}"}
    deadline_str = (date.today() + timedelta(days=25)).isoformat()

    res_job = client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Open Drive For Testers",
            "company": "Test Org",
            "location": "Chennai",
            "salary_range": "₹14 LPA",
            "deadline": deadline_str,
            "skills_required": ["Python"],
            "description": "Open drive.",
        },
    )
    job_id = res_job.json()["id"]

    res_apply = client.post("/api/v1/applications/apply", headers=headers_c, json={"job_id": job_id})
    assert res_apply.status_code == 400
    assert "upload a resume" in res_apply.json()["detail"].lower()


def test_application_ownership_isolation(client: TestClient, app_test_users):
    """Verify Student B is forbidden from viewing Student A's application record (HTTP 403)."""
    headers_a = {"Authorization": f"Bearer {app_test_users['token_a']}"}
    headers_b = {"Authorization": f"Bearer {app_test_users['token_b']}"}
    headers_o = {"Authorization": f"Bearer {app_test_users['token_o']}"}
    deadline_str = (date.today() + timedelta(days=25)).isoformat()

    # Student A uploads resume and applies
    docx_bytes = create_sample_docx("Python, Go")
    files = {"file": ("isolation_resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
    client.post("/api/v1/resumes/upload", headers=headers_a, files=files)

    res_job = client.post(
        "/api/v1/jobs/",
        headers=headers_o,
        json={
            "title": "Target Drive",
            "company": "Secure Systems",
            "location": "Noida",
            "salary_range": "₹18 LPA",
            "deadline": deadline_str,
            "skills_required": ["Go"],
            "description": "Secure drive.",
        },
    )
    job_id = res_job.json()["id"]

    res_apply = client.post("/api/v1/applications/apply", headers=headers_a, json={"job_id": job_id})
    app_id = res_apply.json()["id"]

    # Student B attempts to inspect Student A's application -> 403
    forbidden_res = client.get(f"/api/v1/applications/{app_id}", headers=headers_b)
    assert forbidden_res.status_code == 403
    assert "permission" in forbidden_res.json()["detail"].lower()

    # Student A can inspect -> 200
    owner_res = client.get(f"/api/v1/applications/{app_id}", headers=headers_a)
    assert owner_res.status_code == 200

    # Placement officer can inspect -> 200
    officer_res = client.get(f"/api/v1/applications/{app_id}", headers=headers_o)
    assert officer_res.status_code == 200
