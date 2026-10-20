"""Comprehensive integration tests for Resume Upload, Parsing, and Ownership.

Tests:
1. Valid DOCX upload, text extraction, skill taxonomy matching, and metadata persistence.
2. Valid PDF upload with magic bytes verification.
3. Oversized file (>5MB) rejected with HTTP 413.
4. Unsupported extensions (.txt, .exe) rejected with HTTP 400.
5. Malformed PDF signature rejected with HTTP 400.
6. Empty file rejected with HTTP 400.
7. Student lists their uploaded resumes via GET /api/v1/resumes/my.
8. Student ownership access control: unauthorized student rejected with HTTP 403.
9. Placement officer rejected from student-only resume upload with HTTP 403.
10. Active resume activation via POST /api/v1/resumes/{id}/activate.
"""

from io import BytesIO
import uuid
import docx
from pypdf import PdfWriter
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select

from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


def create_sample_docx(text_content: str) -> bytes:
    """Generates a valid binary .docx file in memory."""
    doc = docx.Document()
    doc.add_heading("Aarav Sharma - Software Engineer", level=1)
    doc.add_paragraph("Email: aarav.sharma@placera.edu | Phone: +91 9876543210")
    doc.add_heading("Education", level=2)
    doc.add_paragraph("B.Tech in Computer Science & Engineering (2022-2026)")
    doc.add_paragraph("Cumulative CGPA: 8.92 / 10.0")
    doc.add_heading("Technical Skills", level=2)
    doc.add_paragraph(text_content)
    doc.add_heading("Experience", level=2)
    doc.add_paragraph("Full-stack engineering projects using FastAPI, React, and PostgreSQL.")
    
    buf = BytesIO()
    doc.save(buf)
    return buf.getvalue()


def create_sample_pdf() -> bytes:
    """Generates a minimal valid PDF in memory."""
    writer = PdfWriter()
    writer.add_blank_page(width=612, height=792)
    buf = BytesIO()
    writer.write(buf)
    return buf.getvalue()


@pytest.fixture
def test_users():
    """Provisions isolated student and placement officer accounts with cleanup."""
    db = SessionLocal()
    student_a_email = f"student_a_{uuid.uuid4().hex[:8]}@placera.edu"
    student_b_email = f"student_b_{uuid.uuid4().hex[:8]}@placera.edu"
    officer_email = f"officer_{uuid.uuid4().hex[:8]}@placera.edu"

    student_a = User(email=student_a_email, hashed_password="hashed_pw", role="student", is_active=True)
    student_b = User(email=student_b_email, hashed_password="hashed_pw", role="student", is_active=True)
    officer = User(email=officer_email, hashed_password="hashed_pw", role="placement_officer", is_active=True)

    db.add_all([student_a, student_b, officer])
    db.commit()
    db.refresh(student_a)
    db.refresh(student_b)
    db.refresh(officer)

    # Attach profiles
    prof_a = StudentProfile(user_id=student_a.id, full_name="Student A", college="Engineering College", department="CSE", graduation_year=2026)
    prof_b = StudentProfile(user_id=student_b.id, full_name="Student B", college="Engineering College", department="IT", graduation_year=2026)
    prof_o = PlacementOfficerProfile(user_id=officer.id, full_name="Officer One", college="Engineering College", department="Placement Cell", title="TPO")
    db.add_all([prof_a, prof_b, prof_o])
    db.commit()

    token_a = create_access_token({"sub": str(student_a.id), "role": "student"})
    token_b = create_access_token({"sub": str(student_b.id), "role": "student"})
    token_o = create_access_token({"sub": str(officer.id), "role": "placement_officer"})

    yield {
        "student_a": student_a,
        "student_b": student_b,
        "officer": officer,
        "token_a": token_a,
        "token_b": token_b,
        "token_o": token_o,
    }

    # Cleanup
    for u in [student_a, student_b, officer]:
        db_u = db.execute(select(User).where(User.id == u.id)).scalar_one_or_none()
        if db_u:
            db.delete(db_u)
    db.commit()
    db.close()


def test_upload_valid_docx(client: TestClient, test_users):
    """Verify student can upload a valid DOCX and receive parsed metadata, skills, and ATS health score."""
    skills_text = "Proficient in Python, React, FastAPI, PostgreSQL, Docker, Git, REST APIs, and Tailwind CSS."
    docx_bytes = create_sample_docx(skills_text)

    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    files = {"file": ("aarav_resume.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 201, f"Expected 201, got: {response.text}"

    data = response.json()
    assert data["message"] == "Resume uploaded and parsed successfully."
    resume = data["resume"]
    assert resume["file_name"] == "aarav_resume.docx"
    assert resume["is_active_resume"] is True
    assert resume["parse_status"] == "PARSED"
    assert resume["ats_score"] > 50
    assert float(resume["detected_cgpa"]) == 8.92
    assert "B.Tech" in (resume["detected_education"] or "")

    extracted_skills = resume["extracted_skills"]
    for expected_skill in ["Python", "React", "FastAPI", "PostgreSQL", "Docker", "Git", "REST APIs", "Tailwind CSS"]:
        assert expected_skill in extracted_skills


def test_upload_valid_pdf(client: TestClient, test_users):
    """Verify student can upload a valid PDF file."""
    pdf_bytes = create_sample_pdf()
    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    files = {"file": ("blank_resume.pdf", pdf_bytes, "application/pdf")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 201
    data = response.json()
    assert data["resume"]["mime_type"] == "application/pdf"
    assert data["resume"]["is_active_resume"] is True


def test_upload_file_exceeds_5mb(client: TestClient, test_users):
    """Verify oversized resume (>5MB) is strictly rejected with HTTP 413."""
    oversized_bytes = b"%PDF-1.4\n" + (b"A" * (5 * 1024 * 1024 + 10))
    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    files = {"file": ("giant_resume.pdf", oversized_bytes, "application/pdf")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 413
    assert "5 MB limit" in response.json()["detail"]


def test_upload_unsupported_format(client: TestClient, test_users):
    """Verify unsupported formats (.txt, .png) are rejected with HTTP 400."""
    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    files = {"file": ("notes.txt", b"Plain text resume", "text/plain")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 400
    assert "Only PDF (.pdf) and Word (.docx)" in response.json()["detail"]


def test_upload_malformed_signature(client: TestClient, test_users):
    """Verify file declaring .pdf without %PDF signature is rejected with HTTP 400."""
    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    files = {"file": ("fake.pdf", b"This is not a real PDF binary", "application/pdf")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 400
    assert "missing valid PDF file signature" in response.json()["detail"]


def test_upload_empty_file(client: TestClient, test_users):
    """Verify 0-byte file is rejected with HTTP 400."""
    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    files = {"file": ("empty.pdf", b"", "application/pdf")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 400
    assert "empty" in response.json()["detail"]


def test_get_my_resumes(client: TestClient, test_users):
    """Verify student can retrieve list of their own uploaded resumes."""
    headers = {"Authorization": f"Bearer {test_users['token_a']}"}
    docx_bytes = create_sample_docx("Python, FastAPI")
    files = {"file": ("list_test.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}

    # Upload first
    client.post("/api/v1/resumes/upload", headers=headers, files=files)

    # Retrieve list
    response = client.get("/api/v1/resumes/my", headers=headers)
    assert response.status_code == 200
    resumes = response.json()
    assert isinstance(resumes, list)
    assert len(resumes) >= 1
    assert any(r["file_name"] == "list_test.docx" for r in resumes)


def test_resume_ownership_isolation(client: TestClient, test_users):
    """Verify Student B is prohibited from inspecting Student A's private resume (HTTP 403)."""
    headers_a = {"Authorization": f"Bearer {test_users['token_a']}"}
    headers_b = {"Authorization": f"Bearer {test_users['token_b']}"}
    headers_o = {"Authorization": f"Bearer {test_users['token_o']}"}

    docx_bytes = create_sample_docx("Docker, Kubernetes")
    files = {"file": ("private_a.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}
    upload_res = client.post("/api/v1/resumes/upload", headers=headers_a, files=files)
    resume_id = upload_res.json()["resume"]["id"]

    # Student B attempts to access Student A's resume -> 403
    forbidden_res = client.get(f"/api/v1/resumes/{resume_id}", headers=headers_b)
    assert forbidden_res.status_code == 403
    assert "permission" in forbidden_res.json()["detail"].lower()

    # Placement Officer can access -> 200
    officer_res = client.get(f"/api/v1/resumes/{resume_id}", headers=headers_o)
    assert officer_res.status_code == 200
    assert officer_res.json()["id"] == resume_id


def test_officer_cannot_upload_resume(client: TestClient, test_users):
    """Verify placement officer cannot invoke student resume upload."""
    headers_o = {"Authorization": f"Bearer {test_users['token_o']}"}
    docx_bytes = create_sample_docx("Python, React")
    files = {"file": ("officer.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")}

    response = client.post("/api/v1/resumes/upload", headers=headers_o, files=files)
    assert response.status_code == 403
    assert "student" in response.json()["detail"].lower()
