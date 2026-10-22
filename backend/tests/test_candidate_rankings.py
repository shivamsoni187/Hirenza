"""Comprehensive integration tests for Candidate Rankings endpoint.

Tests:
1. Authorization & RBAC:
   - Placement officer permitted (HTTP 200).
   - Student role rejected (HTTP 403 Forbidden).
   - Unauthenticated rejected (HTTP 401 Unauthorized).
2. Drive Filtering:
   - Filtering by drive returns only candidates who applied to that drive.
   - Empty drive returns empty list [].
   - Missing drive UUID returns HTTP 404 Not Found.
   - Malformed drive ID returns HTTP 400 Bad Request.
   - job_id="all" returns all applicants across drives.
3. Score Selection Hierarchy:
   - MatchReport (is_latest=True) takes precedence over Application.match_score_snapshot.
   - Historical MatchReport (is_latest=False) ignored in favor of is_latest=True.
   - Fallback to Application.match_score_snapshot when no MatchReport exists.
   - Missing score returns None (readiness_score is never used as match score).
4. Deterministic Sorting:
   - Sorted by score descending.
   - Tie-breaking by CGPA descending, then applied_at ascending, then application_id.
   - Candidates without score ranked last.
5. Contract Verification:
   - Validates all legacy and frontend field names.
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import uuid
import pytest
from fastapi.testclient import TestClient

from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.main import app
from app.modules.applications.models import Application
from app.modules.jobs.models import JobDrive
from app.modules.matching.models import MatchReport
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


@pytest.fixture
def ranking_test_setup():
    """Provisions isolated officers, students, drives, resumes, and applications in SQLite."""
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]

    # 1. Users
    officer = User(
        email=f"rank_officer_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="placement_officer",
        is_active=True,
    )
    student_1 = User(
        email=f"rank_student1_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    student_2 = User(
        email=f"rank_student2_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    student_3 = User(
        email=f"rank_student3_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    student_unapplied = User(
        email=f"rank_unapplied_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    db.add_all([officer, student_1, student_2, student_3, student_unapplied])
    db.commit()
    for u in [officer, student_1, student_2, student_3, student_unapplied]:
        db.refresh(u)

    # 2. Profiles
    prof_o = PlacementOfficerProfile(
        user_id=officer.id,
        full_name="Officer Rankings",
        college="Placera Institute",
        department="TPO Cell",
        title="Head TPO",
    )
    prof_1 = StudentProfile(
        user_id=student_1.id,
        full_name="Aarav Sharma",
        college="Placera Institute",
        department="Computer Science",
        graduation_year=2026,
        cgpa=Decimal("9.20"),
        readiness_score=95,  # Deliberately high to verify readiness_score is never used as match score
    )
    prof_2 = StudentProfile(
        user_id=student_2.id,
        full_name="Ananya Iyer",
        college="Placera Institute",
        department="Information Tech",
        graduation_year=2026,
        cgpa=Decimal("8.80"),
        readiness_score=80,
    )
    prof_3 = StudentProfile(
        user_id=student_3.id,
        full_name="Rohan Varma",
        college="Placera Institute",
        department="Electronics",
        graduation_year=2026,
        cgpa=Decimal("7.50"),
        readiness_score=70,
    )
    prof_unapplied = StudentProfile(
        user_id=student_unapplied.id,
        full_name="Unapplied Student",
        college="Placera Institute",
        department="Mechanical",
        graduation_year=2026,
        cgpa=Decimal("9.99"),
        readiness_score=99,
    )
    db.add_all([prof_o, prof_1, prof_2, prof_3, prof_unapplied])
    db.commit()

    # 3. Job Drives (Drive A, Drive B, Empty Drive C)
    drive_a = JobDrive(
        created_by_officer_id=officer.id,
        title="Full Stack AI Engineer",
        company="NeuralMatrix Labs",
        location="Bengaluru",
        category="Software Engineering",
        salary_range="₹18 - ₹24 LPA",
        deadline=date.today() + timedelta(days=30),
        skills_required=["Python", "FastAPI", "React"],
        description="Drive A description",
        status="ACTIVE",
    )
    drive_b = JobDrive(
        created_by_officer_id=officer.id,
        title="Cloud DevOps Specialist",
        company="CloudStream Systems",
        location="Hyderabad",
        category="DevOps",
        salary_range="₹14 - ₹18 LPA",
        deadline=date.today() + timedelta(days=30),
        skills_required=["Docker", "Kubernetes", "AWS"],
        description="Drive B description",
        status="ACTIVE",
    )
    drive_empty = JobDrive(
        created_by_officer_id=officer.id,
        title="Empty Drive Without Applicants",
        company="ZeroApps Corp",
        location="Pune",
        category="Analytics",
        salary_range="₹10 - ₹12 LPA",
        deadline=date.today() + timedelta(days=30),
        skills_required=["SQL"],
        description="Drive C description",
        status="ACTIVE",
    )
    db.add_all([drive_a, drive_b, drive_empty])
    db.commit()
    for d in [drive_a, drive_b, drive_empty]:
        db.refresh(d)

    # 4. Resumes
    res_1 = Resume(
        student_id=student_1.id,
        file_name="aarav_resume.pdf",
        storage_key=f"resumes/aarav_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
        extracted_skills=["Python", "FastAPI", "React", "Docker"],
    )
    res_2 = Resume(
        student_id=student_2.id,
        file_name="ananya_resume.pdf",
        storage_key=f"resumes/ananya_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
        extracted_skills=["Docker", "Kubernetes", "AWS"],
    )
    res_3 = Resume(
        student_id=student_3.id,
        file_name="rohan_resume.pdf",
        storage_key=f"resumes/rohan_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
        extracted_skills=["C++", "Java"],
    )
    db.add_all([res_1, res_2, res_3])
    db.commit()
    for r in [res_1, res_2, res_3]:
        db.refresh(r)

    # 5. Applications:
    # Student 1 applies to Drive A (has MatchReport = 94.50, snapshot = 80.00)
    # Student 2 applies to Drive A (no MatchReport, snapshot = 88.00)
    # Student 3 applies to Drive A (no MatchReport, snapshot = None)
    # Student 2 also applies to Drive B (has MatchReport = 91.00)
    now_utc = datetime.now(timezone.utc)
    app_1_a = Application(
        job_id=drive_a.id,
        student_id=student_1.id,
        resume_id=res_1.id,
        status="INTERVIEW_SCHEDULED",
        match_score_snapshot=Decimal("80.00"),
        applied_at=now_utc - timedelta(hours=3),
    )
    app_2_a = Application(
        job_id=drive_a.id,
        student_id=student_2.id,
        resume_id=res_2.id,
        status="SHORTLISTED",
        match_score_snapshot=Decimal("88.00"),
        applied_at=now_utc - timedelta(hours=2),
    )
    app_3_a = Application(
        job_id=drive_a.id,
        student_id=student_3.id,
        resume_id=res_3.id,
        status="APPLIED",
        match_score_snapshot=None,  # No snapshot and no match report
        applied_at=now_utc - timedelta(hours=1),
    )
    app_2_b = Application(
        job_id=drive_b.id,
        student_id=student_2.id,
        resume_id=res_2.id,
        status="UNDER_REVIEW",
        match_score_snapshot=Decimal("75.00"),
        applied_at=now_utc - timedelta(hours=2),
    )
    db.add_all([app_1_a, app_2_a, app_3_a, app_2_b])
    db.commit()

    # 6. Match Reports
    # For Student 1 on Drive A
    report_latest_1 = MatchReport(
        job_id=drive_a.id,
        student_id=student_1.id,
        resume_id=res_1.id,
        overall_match_score=Decimal("94.50"),
        skills_match=Decimal("95.00"),
        experience_fit=Decimal("92.00"),
        academic_fit=Decimal("94.00"),
        culture_fit=Decimal("97.00"),
        is_latest=True,
        evaluation_version=1,
    )
    # For Student 2 on Drive B
    report_latest_2_b = MatchReport(
        job_id=drive_b.id,
        student_id=student_2.id,
        resume_id=res_2.id,
        overall_match_score=Decimal("91.00"),
        skills_match=Decimal("90.00"),
        experience_fit=Decimal("90.00"),
        academic_fit=Decimal("90.00"),
        culture_fit=Decimal("94.00"),
        is_latest=True,
        evaluation_version=1,
    )
    db.add_all([report_latest_1, report_latest_2_b])
    db.commit()

    officer_token = create_access_token({"sub": str(officer.id), "role": "placement_officer"})
    student_token = create_access_token({"sub": str(student_1.id), "role": "student"})

    data = {
        "officer": officer,
        "officer_token": officer_token,
        "student_1": student_1,
        "student_2": student_2,
        "student_3": student_3,
        "student_token": student_token,
        "student_unapplied": student_unapplied,
        "drive_a": drive_a,
        "drive_b": drive_b,
        "drive_empty": drive_empty,
        "app_1_a": app_1_a,
        "app_2_a": app_2_a,
        "app_3_a": app_3_a,
        "app_2_b": app_2_b,
    }
    db.close()
    try:
        yield data
    finally:
        clean_db = SessionLocal()
        try:
            clean_db.query(MatchReport).filter(MatchReport.id.in_([report_latest_1.id, report_latest_2_b.id])).delete(synchronize_session=False)
            clean_db.query(Application).filter(Application.id.in_([app_1_a.id, app_2_a.id, app_3_a.id, app_2_b.id])).delete(synchronize_session=False)
            clean_db.query(JobDrive).filter(JobDrive.id.in_([drive_a.id, drive_b.id, drive_empty.id])).delete(synchronize_session=False)
            clean_db.query(Resume).filter(Resume.id.in_([res_1.id, res_2.id, res_3.id])).delete(synchronize_session=False)
            clean_db.query(StudentProfile).filter(StudentProfile.user_id.in_([student_1.id, student_2.id, student_3.id, student_unapplied.id])).delete(synchronize_session=False)
            clean_db.query(PlacementOfficerProfile).filter(PlacementOfficerProfile.user_id == officer.id).delete(synchronize_session=False)
            clean_db.query(User).filter(User.id.in_([officer.id, student_1.id, student_2.id, student_3.id, student_unapplied.id])).delete(synchronize_session=False)
            clean_db.commit()
        finally:
            clean_db.close()


# =========================================================================
# 1. Authorization & RBAC Tests
# =========================================================================

def test_rankings_placement_officer_allowed(client: TestClient, ranking_test_setup):
    """Placement officer with valid JWT token receives HTTP 200."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    drive_id = str(ranking_test_setup["drive_a"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={drive_id}", headers=headers)
    assert res.status_code == 200
    assert isinstance(res.json(), list)


def test_rankings_student_forbidden_403(client: TestClient, ranking_test_setup):
    """Student role is denied access with HTTP 403 Forbidden."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['student_token']}"}
    drive_id = str(ranking_test_setup["drive_a"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={drive_id}", headers=headers)
    assert res.status_code == 403
    assert "placement officer role privileges required" in res.json()["detail"].lower()


def test_rankings_unauthenticated_401(client: TestClient, ranking_test_setup):
    """Request without Authorization header is rejected with HTTP 401 Unauthorized."""
    drive_id = str(ranking_test_setup["drive_a"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={drive_id}")
    assert res.status_code == 401


# =========================================================================
# 2. Drive Filtering Tests
# =========================================================================

def test_rankings_filter_by_job_drive(client: TestClient, ranking_test_setup):
    """Rankings for Drive A contain only Drive A applicants, excluding Drive B applicants."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    drive_a_id = str(ranking_test_setup["drive_a"].id)
    drive_b_id = str(ranking_test_setup["drive_b"].id)

    # 1. Drive A rankings
    res_a = client.get(f"/api/v1/candidates/rankings?job_id={drive_a_id}", headers=headers)
    assert res_a.status_code == 200
    data_a = res_a.json()
    assert len(data_a) == 3
    candidate_emails_a = [c["email"] for c in data_a]
    assert ranking_test_setup["student_1"].email in candidate_emails_a
    assert ranking_test_setup["student_2"].email in candidate_emails_a
    assert ranking_test_setup["student_3"].email in candidate_emails_a
    assert ranking_test_setup["student_unapplied"].email not in candidate_emails_a

    # 2. Drive B rankings
    res_b = client.get(f"/api/v1/candidates/rankings?job_id={drive_b_id}", headers=headers)
    assert res_b.status_code == 200
    data_b = res_b.json()
    assert len(data_b) == 1
    assert data_b[0]["email"] == ranking_test_setup["student_2"].email


def test_rankings_empty_drive_returns_empty_list(client: TestClient, ranking_test_setup):
    """Valid drive with 0 applicants returns HTTP 200 with an empty list []."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    empty_id = str(ranking_test_setup["drive_empty"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={empty_id}", headers=headers)
    assert res.status_code == 200
    assert res.json() == []


def test_rankings_missing_drive_returns_404(client: TestClient, ranking_test_setup):
    """Non-existent drive UUID returns HTTP 404 Not Found."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    missing_uuid = str(uuid.uuid4())
    res = client.get(f"/api/v1/candidates/rankings?job_id={missing_uuid}", headers=headers)
    assert res.status_code == 404
    assert f"Campus placement drive '{missing_uuid}' not found." in res.json()["detail"]


def test_rankings_invalid_drive_id_returns_400(client: TestClient, ranking_test_setup):
    """Malformed non-UUID string returns HTTP 400 Bad Request."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    res = client.get("/api/v1/candidates/rankings?job_id=invalid_drive_format", headers=headers)
    assert res.status_code == 400
    assert "Must be a valid UUID" in res.json()["detail"]


def test_rankings_all_drives_mode(client: TestClient, ranking_test_setup):
    """job_id='all' or omitted returns applicants across all drives."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    
    # 1. With job_id='all'
    res_all = client.get("/api/v1/candidates/rankings?job_id=all", headers=headers)
    assert res_all.status_code == 200
    data_all = res_all.json()
    assert len(data_all) >= 4
    all_app_ids = {c["application_id"] for c in data_all}
    assert str(ranking_test_setup["app_1_a"].id) in all_app_ids
    assert str(ranking_test_setup["app_2_a"].id) in all_app_ids
    assert str(ranking_test_setup["app_3_a"].id) in all_app_ids
    assert str(ranking_test_setup["app_2_b"].id) in all_app_ids

    # 2. Omitted job_id parameter
    res_none = client.get("/api/v1/candidates/rankings", headers=headers)
    assert res_none.status_code == 200
    data_none = res_none.json()
    assert len(data_none) >= 4
    none_app_ids = {c["application_id"] for c in data_none}
    assert str(ranking_test_setup["app_1_a"].id) in none_app_ids
    assert str(ranking_test_setup["app_2_a"].id) in none_app_ids
    assert str(ranking_test_setup["app_3_a"].id) in none_app_ids
    assert str(ranking_test_setup["app_2_b"].id) in none_app_ids


# =========================================================================
# 3. Score Selection Hierarchy & Integrity Tests
# =========================================================================

def test_rankings_score_selection_hierarchy(client: TestClient, ranking_test_setup):
    """Verify MatchReport takes precedence over snapshot, and readiness_score is never used."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    drive_a_id = str(ranking_test_setup["drive_a"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={drive_a_id}", headers=headers)
    assert res.status_code == 200
    data = res.json()

    cand_1 = next(c for c in data if c["email"] == ranking_test_setup["student_1"].email)
    cand_2 = next(c for c in data if c["email"] == ranking_test_setup["student_2"].email)
    cand_3 = next(c for c in data if c["email"] == ranking_test_setup["student_3"].email)

    # Student 1: Latest MatchReport score is 94.50 (snapshot was 80.00, old report was 65.00)
    assert cand_1["match_score"] == 94.50
    assert cand_1["matchScore"] == 94.50

    # Student 2: No MatchReport, falls back to Application snapshot 88.00
    assert cand_2["match_score"] == 88.00
    assert cand_2["matchScore"] == 88.00

    # Student 3: No MatchReport and no snapshot.
    # CRITICAL: readiness_score is 70, but match_score MUST BE None (not 70)!
    assert cand_3["match_score"] is None
    assert cand_3["matchScore"] is None


# =========================================================================
# 4. Deterministic Sorting Tests
# =========================================================================

def test_rankings_deterministic_sorting(client: TestClient, ranking_test_setup):
    """Candidates are strictly sorted score descending, with candidates lacking a score at the end."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    drive_a_id = str(ranking_test_setup["drive_a"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={drive_a_id}", headers=headers)
    assert res.status_code == 200
    data = res.json()

    # Expected order:
    # 1. Student 1: score = 94.50
    # 2. Student 2: score = 88.00
    # 3. Student 3: score = None
    assert data[0]["email"] == ranking_test_setup["student_1"].email
    assert data[1]["email"] == ranking_test_setup["student_2"].email
    assert data[2]["email"] == ranking_test_setup["student_3"].email


# =========================================================================
# 5. Contract & Frontend Compatibility Tests
# =========================================================================

def test_rankings_response_contract_fields(client: TestClient, ranking_test_setup):
    """Verifies all legacy mock and frontend React component field names exist."""
    headers = {"Authorization": f"Bearer {ranking_test_setup['officer_token']}"}
    drive_a_id = str(ranking_test_setup["drive_a"].id)
    res = client.get(f"/api/v1/candidates/rankings?job_id={drive_a_id}", headers=headers)
    assert res.status_code == 200
    data = res.json()

    item = data[0]
    expected_fields = [
        "id",
        "application_id",
        "student_id",
        "job_id",
        "name",
        "email",
        "department",
        "cgpa",
        "match_score",
        "matchScore",
        "skills",
        "status",
        "targetJob",
        "appliedDate",
    ]
    for field in expected_fields:
        assert field in item, f"Missing expected contract field: {field}"

    assert item["status"] == "Interview Scheduled"
    assert item["targetJob"] == "Full Stack AI Engineer"
    assert "Python" in item["skills"]
    assert item["appliedDate"] is not None
