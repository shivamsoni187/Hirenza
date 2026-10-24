"""Comprehensive integration and unit tests for Cloudinary asset management:
- Student resume upload to authenticated Cloudinary vault
- Student resume history listing and active switching
- Secure signed download URL generation and ownership enforcement
- Resume deletion and active fallback
- Placement officer company logo image upload, validation, and replacement
- Role-based access control and error handling when unconfigured or failed
"""

from io import BytesIO
import uuid
import pytest
from fastapi.testclient import TestClient

from app.core.cloudinary import CloudinaryService
from app.core.config import settings
from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User
from tests.test_resumes import create_sample_docx, create_sample_pdf


def create_minimal_png() -> bytes:
    """Creates a minimal valid 1x1 PNG image in memory."""
    return (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06"
        b"\x00\x00\x00\x1f\x15c4\x00\x00\x00\rIDATx\x9cc`\x00\x00\x00\x02\x00\x01H\xaf"
        b"\xa4q\x00\x00\x00\x00IEND\xaeB`\x82"
    )


@pytest.fixture
def auth_fixture():
    db = SessionLocal()
    st_id = uuid.uuid4()
    st2_id = uuid.uuid4()
    off_id = uuid.uuid4()

    student = User(id=st_id, email=f"st_{st_id.hex[:6]}@hirenza.edu", hashed_password="pw", role="student", is_active=True)
    other_student = User(id=st2_id, email=f"st2_{st2_id.hex[:6]}@hirenza.edu", hashed_password="pw", role="student", is_active=True)
    officer = User(id=off_id, email=f"off_{off_id.hex[:6]}@hirenza.edu", hashed_password="pw", role="placement_officer", is_active=True)

    db.add_all([student, other_student, officer])
    db.commit()

    prof_st = StudentProfile(user_id=st_id, full_name="Cloud Student", college="Hirenza Eng", department="CSE", graduation_year=2026)
    prof_st2 = StudentProfile(user_id=st2_id, full_name="Other Student", college="Hirenza Eng", department="IT", graduation_year=2026)
    prof_off = PlacementOfficerProfile(user_id=off_id, full_name="Placement Lead", college="Hirenza Eng", department="Placement", title="Head TPO")

    db.add_all([prof_st, prof_st2, prof_off])
    db.commit()

    token_st = create_access_token({"sub": str(st_id), "role": "student"})
    token_st2 = create_access_token({"sub": str(st2_id), "role": "student"})
    token_off = create_access_token({"sub": str(off_id), "role": "placement_officer"})

    yield {
        "student_id": st_id,
        "other_student_id": st2_id,
        "officer_id": off_id,
        "token_student": token_st,
        "token_other": token_st2,
        "token_officer": token_off,
    }

    # Cleanup
    uids = [st_id, st2_id, off_id]
    for job in db.query(JobDrive).filter(JobDrive.created_by_officer_id.in_(uids)).all():
        db.delete(job)
    for res in db.query(Resume).filter(Resume.student_id.in_(uids)).all():
        db.delete(res)
    db.commit()

    for uid in uids:
        u = db.get(User, uid)
        if u:
            db.delete(u)
    db.commit()
    db.close()


def test_resume_upload_populates_cloudinary_metadata(client: TestClient, auth_fixture):
    """Uploading a resume must populate cloudinary_public_id and cloudinary_url."""
    headers = {"Authorization": f"Bearer {auth_fixture['token_student']}"}
    files = {"file": ("cloud_resume.pdf", create_sample_pdf(), "application/pdf")}

    response = client.post("/api/v1/resumes/upload", headers=headers, files=files)
    assert response.status_code == 201
    data = response.json()["resume"]

    assert data["cloudinary_public_id"] is not None
    assert "hirenza/resumes" in data["cloudinary_public_id"]
    assert data["cloudinary_url"] is not None
    assert "https://res.cloudinary.com" in data["cloudinary_url"]
    assert data["is_active_resume"] is True


def test_resume_download_signed_url_and_ownership(client: TestClient, auth_fixture):
    """Student can generate signed download URL for own resume; other students receive 403."""
    headers_st = {"Authorization": f"Bearer {auth_fixture['token_student']}"}
    headers_other = {"Authorization": f"Bearer {auth_fixture['token_other']}"}

    # Upload resume
    upload_res = client.post(
        "/api/v1/resumes/upload",
        headers=headers_st,
        files={"file": ("my_resume.pdf", create_sample_pdf(), "application/pdf")},
    )
    assert upload_res.status_code == 201
    resume_id = upload_res.json()["resume"]["id"]

    # 1. Owner downloads
    dl_res = client.get(f"/api/v1/resumes/{resume_id}/download", headers=headers_st)
    assert dl_res.status_code == 200
    dl_data = dl_res.json()
    assert "download_url" in dl_data
    assert dl_data["file_name"] == "my_resume.pdf"
    assert dl_data["expires_in_seconds"] == 300

    # 2. Unauthorized student receives 403
    unauth_res = client.get(f"/api/v1/resumes/{resume_id}/download", headers=headers_other)
    assert unauth_res.status_code == 403


def test_resume_delete_and_active_fallback(client: TestClient, auth_fixture):
    """Deleting a resume removes it from DB and updates active resume on profile."""
    headers_st = {"Authorization": f"Bearer {auth_fixture['token_student']}"}

    # Upload two resumes
    res1 = client.post("/api/v1/resumes/upload", headers=headers_st, files={"file": ("v1.pdf", create_sample_pdf(), "application/pdf")})
    assert res1.status_code == 201
    id1 = res1.json()["resume"]["id"]

    res2 = client.post("/api/v1/resumes/upload", headers=headers_st, files={"file": ("v2.pdf", create_sample_pdf(), "application/pdf")})
    assert res2.status_code == 201
    id2 = res2.json()["resume"]["id"]

    # Delete active resume (id2)
    del_res = client.delete(f"/api/v1/resumes/{id2}", headers=headers_st)
    assert del_res.status_code == 200

    # Verify id1 is now active
    my_res = client.get("/api/v1/resumes/my", headers=headers_st)
    assert my_res.status_code == 200
    resumes = my_res.json()
    assert len(resumes) == 1
    assert resumes[0]["id"] == id1
    assert resumes[0]["is_active_resume"] is True


def test_company_logo_upload_officer_success(client: TestClient, auth_fixture):
    """Placement officer can upload valid company logo image."""
    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}
    files = {"file": ("google_logo.png", create_minimal_png(), "image/png")}

    response = client.post("/api/v1/jobs/upload-logo", headers=headers_off, files=files)
    assert response.status_code == 200
    data = response.json()

    assert "https://res.cloudinary.com" in data["url"]
    assert "hirenza/company_logos" in data["public_id"]
    assert data["format"] in ["png", "webp", "jpg"]


def test_company_logo_upload_student_forbidden(client: TestClient, auth_fixture):
    """Students are rejected from uploading company logos with HTTP 403."""
    headers_st = {"Authorization": f"Bearer {auth_fixture['token_student']}"}
    files = {"file": ("logo.png", create_minimal_png(), "image/png")}

    response = client.post("/api/v1/jobs/upload-logo", headers=headers_st, files=files)
    assert response.status_code == 403


def test_company_logo_upload_invalid_file_rejected(client: TestClient, auth_fixture):
    """Non-image files (e.g. text/pdf) are rejected with HTTP 400."""
    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}
    files = {"file": ("malicious.exe", b"MZ\x90\x00\x03\x00\x00\x00", "application/octet-stream")}

    response = client.post("/api/v1/jobs/upload-logo", headers=headers_off, files=files)
    assert response.status_code == 400


def test_company_logo_upload_oversized_rejected(client: TestClient, auth_fixture):
    """Images exceeding 2MB are rejected with HTTP 413."""
    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}
    huge_image = create_minimal_png() + (b"\x00" * (2 * 1024 * 1024 + 50))
    files = {"file": ("giant.png", huge_image, "image/png")}

    response = client.post("/api/v1/jobs/upload-logo", headers=headers_off, files=files)
    assert response.status_code == 413


def test_cloudinary_unconfigured_error(monkeypatch, client: TestClient, auth_fixture):
    """When Cloudinary credentials are not configured, upload endpoints return HTTP 503."""
    monkeypatch.setattr(CloudinaryService, "is_configured", lambda: False)
    monkeypatch.setattr(settings, "APP_ENV", "production")

    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}
    files = {"file": ("logo.png", create_minimal_png(), "image/png")}

    res = client.post("/api/v1/jobs/upload-logo", headers=headers_off, files=files)
    assert res.status_code == 503
    assert "Cloudinary storage service is not configured" in res.json()["detail"]


def test_cloudinary_upload_failure_returns_502(monkeypatch, client: TestClient, auth_fixture):
    """When Cloudinary API throws an error during upload, endpoint returns HTTP 502."""
    import cloudinary.uploader

    def failing_upload(*args, **kwargs):
        raise RuntimeError("Cloudinary network timeout")

    monkeypatch.setattr(cloudinary.uploader, "upload", failing_upload)

    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}
    files = {"file": ("logo.png", create_minimal_png(), "image/png")}

    res = client.post("/api/v1/jobs/upload-logo", headers=headers_off, files=files)
    assert res.status_code == 502
    assert "Failed to upload company logo" in res.json()["detail"]


def test_job_create_and_update_with_logo_and_cleanup(monkeypatch, client: TestClient, auth_fixture):
    """Placement officer can create a drive with a logo and updating logo cleans up previous asset."""
    deleted_assets = []
    import cloudinary.uploader
    monkeypatch.setattr(cloudinary.uploader, "destroy", lambda pid, **kwargs: deleted_assets.append(pid) or {"result": "ok"})

    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}

    # 1. Create job with logo
    create_payload = {
        "title": "Cloud Architect",
        "company": "SkyHigh Systems",
        "company_logo_url": "https://res.cloudinary.com/test-cloud/image/upload/v1/hirenza/company_logos/logo1.png",
        "company_logo_public_id": "hirenza/company_logos/logo1",
        "location": "Remote, India",
        "employment_type": "Full-Time",
        "category": "Cloud Engineering",
        "salary_range": "₹22 - ₹30 LPA",
        "min_cgpa": 7.5,
        "deadline": "2026-12-31",
        "skills_required": ["AWS", "Terraform", "Kubernetes"],
        "description": "Design secure multi-region cloud infrastructures.",
    }
    create_res = client.post("/api/v1/jobs/", headers=headers_off, json=create_payload)
    assert create_res.status_code == 201
    job_id = create_res.json()["id"]
    assert create_res.json()["company_logo_public_id"] == "hirenza/company_logos/logo1"

    # 2. Update job with new logo
    update_payload = {
        "company_logo_url": "https://res.cloudinary.com/test-cloud/image/upload/v1/hirenza/company_logos/logo2.png",
        "company_logo_public_id": "hirenza/company_logos/logo2",
    }
    update_res = client.put(f"/api/v1/jobs/{job_id}", headers=headers_off, json=update_payload)
    assert update_res.status_code == 200
    assert update_res.json()["company_logo_public_id"] == "hirenza/company_logos/logo2"

    # 3. Verify old logo was deleted
    assert "hirenza/company_logos/logo1" in deleted_assets


def test_active_resume_activation_and_profile_sync(client: TestClient, auth_fixture):
    """Student can switch active resume and profile active_resume_id updates."""
    headers_st = {"Authorization": f"Bearer {auth_fixture['token_student']}"}

    # Upload two resumes
    res1 = client.post("/api/v1/resumes/upload", headers=headers_st, files={"file": ("first.pdf", create_sample_pdf(), "application/pdf")})
    assert res1.status_code == 201
    id1 = res1.json()["resume"]["id"]

    res2 = client.post("/api/v1/resumes/upload", headers=headers_st, files={"file": ("second.pdf", create_sample_pdf(), "application/pdf")})
    assert res2.status_code == 201
    id2 = res2.json()["resume"]["id"]

    # Verify id2 is currently active
    my_res = client.get("/api/v1/resumes/my", headers=headers_st)
    assert my_res.status_code == 200
    resumes = my_res.json()
    r1 = next(r for r in resumes if r["id"] == id1)
    r2 = next(r for r in resumes if r["id"] == id2)
    assert r1["is_active_resume"] is False
    assert r2["is_active_resume"] is True

    # Activate id1
    act_res = client.post(f"/api/v1/resumes/{id1}/activate", headers=headers_st)
    assert act_res.status_code == 200
    assert act_res.json()["is_active_resume"] is True

    # Re-verify my resumes
    my_res_after = client.get("/api/v1/resumes/my", headers=headers_st)
    resumes_after = my_res_after.json()
    r1_after = next(r for r in resumes_after if r["id"] == id1)
    r2_after = next(r for r in resumes_after if r["id"] == id2)
    assert r1_after["is_active_resume"] is True
    assert r2_after["is_active_resume"] is False


def test_cross_student_resume_authorization_checks(client: TestClient, auth_fixture):
    """Students cannot activate, delete, or download another student's resume."""
    headers_st = {"Authorization": f"Bearer {auth_fixture['token_student']}"}
    headers_other = {"Authorization": f"Bearer {auth_fixture['token_other']}"}

    upload_res = client.post(
        "/api/v1/resumes/upload",
        headers=headers_st,
        files={"file": ("private.pdf", create_sample_pdf(), "application/pdf")},
    )
    assert upload_res.status_code == 201
    resume_id = upload_res.json()["resume"]["id"]

    # Other student attempts to activate -> 403
    act_res = client.post(f"/api/v1/resumes/{resume_id}/activate", headers=headers_other)
    assert act_res.status_code == 403

    # Other student attempts to delete -> 403
    del_res = client.delete(f"/api/v1/resumes/{resume_id}", headers=headers_other)
    assert del_res.status_code == 403


def test_active_resume_switch_affects_matching_and_skill_gap(client: TestClient, auth_fixture):
    """Switching active resume updates the skills evaluated by matching engine and skill gap analysis."""
    headers_st = {"Authorization": f"Bearer {auth_fixture['token_student']}"}
    headers_off = {"Authorization": f"Bearer {auth_fixture['token_officer']}"}

    # 1. Placement officer posts Python/FastAPI backend drive
    job_payload = {
        "title": "Backend SDE-1",
        "company": "API Dynamics",
        "location": "Bengaluru, India",
        "employment_type": "Full-Time",
        "category": "Software Development",
        "salary_range": "₹15 - ₹20 LPA",
        "min_cgpa": 7.0,
        "deadline": "2026-12-31",
        "skills_required": ["Python", "FastAPI"],
        "description": "Building high throughput APIs.",
    }
    job_res = client.post("/api/v1/jobs/", headers=headers_off, json=job_payload)
    assert job_res.status_code == 201
    job_id = job_res.json()["id"]

    # 2. Student uploads Resume 1 (contains Python and FastAPI)
    res1 = client.post(
        "/api/v1/resumes/upload",
        headers=headers_st,
        files={"file": ("python_dev.pdf", create_sample_pdf(), "application/pdf")},
    )
    assert res1.status_code == 201
    id1 = res1.json()["resume"]["id"]

    # 3. Student uploads Resume 2 (contains React/JavaScript from docx sample)
    res2 = client.post(
        "/api/v1/resumes/upload",
        headers=headers_st,
        files={"file": ("frontend_dev.docx", create_sample_docx("React, JavaScript, HTML, CSS, Tailwind"), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
    )
    assert res2.status_code == 201
    id2 = res2.json()["resume"]["id"]

    # Right now, Resume 2 is active. Match report evaluates against Resume 2
    report_res2 = client.get(f"/api/v1/matching/report/{job_id}", headers=headers_st)
    assert report_res2.status_code == 200
    data2 = report_res2.json()
    assert data2["resume_id"] == id2

    # 4. Student activates Resume 1
    act_res = client.post(f"/api/v1/resumes/{id1}/activate", headers=headers_st)
    assert act_res.status_code == 200

    # 5. Matching now evaluates against Resume 1
    report_res1 = client.get(f"/api/v1/matching/report/{job_id}", headers=headers_st)
    assert report_res1.status_code == 200
    data1 = report_res1.json()
    assert data1["resume_id"] == id1

    # 6. Skill gap endpoint also uses the active resume
    gap_res = client.get("/api/v1/students/skill-gap", headers=headers_st)
    assert gap_res.status_code == 200
    gap_data = gap_res.json()
    assert "target_role" in gap_data
    assert "gap_skills" in gap_data


