"""Integration and unit tests for Placement Analytics & Dashboard API.

Tests:
1. Authorization & RBAC:
   - Placement officer access permitted (HTTP 200).
   - Student role forbidden (HTTP 403).
   - Unauthenticated access denied (HTTP 401).
2. Empty Database Safeguard:
   - Zero counts, 0.0 rate, empty department list, None package estimates, no division by zero.
3. KPI Counts & Calculation Integrity:
   - totalStudents, registeredStudents, placedStudents, offersMade, placementRate.
4. Active Drives & Partner Companies:
   - Status filtering and distinct company name aggregation.
5. Department Breakdown & Deduplication:
   - Multiple offers for one student counted only once in department placed count.
   - Discipline-specific rate and avgLpa calculations.
6. Package & Salary Range Safeguards:
   - Salary ranges from drives without selected applicants excluded.
   - Missing, malformed ("Negotiable", "Not Disclosed"), and raw INR ranges handled safely.
   - Values clearly labeled as estimates.
7. Frontend Response Contract:
   - Validates all camelCase and legacy snake_case fields expected by PlacementDashboard.jsx.
8. parse_salary_range Unit Tests:
   - Verifies regex extraction and calendar year filtering.
"""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
import uuid
import pytest
from fastapi.testclient import TestClient

from app.api.v1.endpoints.analytics import parse_salary_range
from app.core.security import create_access_token
from app.db.session import SessionLocal
from app.main import app
from app.modules.applications.models import Application
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


@pytest.fixture
def auth_tokens():
    """Generates valid tokens for placement officer and student users."""
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]

    officer = User(
        email=f"tpo_{suffix}@placera.edu",
        hashed_password="hashed_password",
        role="placement_officer",
        is_active=True,
    )
    student = User(
        email=f"stu_{suffix}@placera.edu",
        hashed_password="hashed_password",
        role="student",
        is_active=True,
    )
    db.add_all([officer, student])
    db.commit()
    db.refresh(officer)
    db.refresh(student)

    officer_token = create_access_token({"sub": str(officer.id), "role": "placement_officer"})
    student_token = create_access_token({"sub": str(student.id), "role": "student"})

    yield {
        "officer": officer,
        "officer_token": officer_token,
        "student": student,
        "student_token": student_token,
    }

    # Teardown
    clean_db = SessionLocal()
    try:
        clean_db.query(User).filter(User.id.in_([officer.id, student.id])).delete(synchronize_session=False)
        clean_db.commit()
    finally:
        clean_db.close()


@pytest.fixture
def analytics_seed_data():
    """Seeds complex placement scenario with multiple departments, drives, and applications."""
    db = SessionLocal()
    suffix = uuid.uuid4().hex[:8]

    # 1. Users
    officer = User(
        email=f"analytics_tpo_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="placement_officer",
        is_active=True,
    )
    # Student 1 (CS): Placed in 2 drives (NexusCloud & NeuralMatrix)
    student_1 = User(
        email=f"cs_placed1_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    # Student 2 (CS): Placed in 1 drive (PulsePay - Negotiable salary)
    student_2 = User(
        email=f"cs_placed2_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    # Student 3 (CS): Not placed (Rejected)
    student_3 = User(
        email=f"cs_unplaced_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    # Student 4 (ECE): Placed in 1 drive (Intel)
    student_4 = User(
        email=f"ece_placed_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    # Student 5 (ECE): No applications
    student_5 = User(
        email=f"ece_unplaced_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )
    # Student 6: Registered account without profile (unregistered student)
    student_6_unregistered = User(
        email=f"unregistered_{suffix}@placera.edu",
        hashed_password="hashed_pw",
        role="student",
        is_active=True,
    )

    db.add_all([officer, student_1, student_2, student_3, student_4, student_5, student_6_unregistered])
    db.commit()
    for u in [officer, student_1, student_2, student_3, student_4, student_5, student_6_unregistered]:
        db.refresh(u)

    # 2. Profiles
    prof_o = PlacementOfficerProfile(
        user_id=officer.id,
        full_name="Dr. TPO Head",
        college="Placera Institute",
        department="Placement Cell",
        title="Head of Placements",
    )
    prof_1 = StudentProfile(
        user_id=student_1.id,
        full_name="Aarav Sharma",
        college="Placera Institute",
        department="Computer Science",
        graduation_year=2026,
        cgpa=Decimal("9.20"),
    )
    prof_2 = StudentProfile(
        user_id=student_2.id,
        full_name="Ananya Iyer",
        college="Placera Institute",
        department="Computer Science",
        graduation_year=2026,
        cgpa=Decimal("8.80"),
    )
    prof_3 = StudentProfile(
        user_id=student_3.id,
        full_name="Rohan Verma",
        college="Placera Institute",
        department="Computer Science",
        graduation_year=2026,
        cgpa=Decimal("7.50"),
    )
    prof_4 = StudentProfile(
        user_id=student_4.id,
        full_name="Kavya Nair",
        college="Placera Institute",
        department="Electronics",
        graduation_year=2026,
        cgpa=Decimal("8.50"),
    )
    prof_5 = StudentProfile(
        user_id=student_5.id,
        full_name="Vikram Patel",
        college="Placera Institute",
        department="Electronics",
        graduation_year=2026,
        cgpa=Decimal("7.90"),
    )
    db.add_all([prof_o, prof_1, prof_2, prof_3, prof_4, prof_5])
    db.commit()

    # 3. Resumes
    res_1 = Resume(
        student_id=student_1.id,
        file_name="res1.pdf",
        storage_key=f"resumes/res1_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
    )
    res_2 = Resume(
        student_id=student_2.id,
        file_name="res2.pdf",
        storage_key=f"resumes/res2_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
    )
    res_3 = Resume(
        student_id=student_3.id,
        file_name="res3.pdf",
        storage_key=f"resumes/res3_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
    )
    res_4 = Resume(
        student_id=student_4.id,
        file_name="res4.pdf",
        storage_key=f"resumes/res4_{suffix}.pdf",
        file_size_bytes=1024,
        parse_status="PARSED",
    )
    db.add_all([res_1, res_2, res_3, res_4])
    db.commit()
    for r in [res_1, res_2, res_3, res_4]:
        db.refresh(r)

    # 4. Job Drives
    # Drive 1: NexusCloud - ACTIVE, salary "₹18 - ₹24 LPA"
    drive_1 = JobDrive(
        created_by_officer_id=officer.id,
        title="Cloud Engineer",
        company="NexusCloud",
        location="Bengaluru",
        category="Cloud",
        salary_range="₹18 - ₹24 LPA",
        deadline=date.today() + timedelta(days=30),
        skills_required=["AWS", "Python"],
        description="Drive 1",
        status="ACTIVE",
    )
    # Drive 2: NeuralMatrix - ACTIVE, salary "₹22 - ₹30 LPA"
    drive_2 = JobDrive(
        created_by_officer_id=officer.id,
        title="AI Engineer",
        company="NeuralMatrix",
        location="Hyderabad",
        category="AI",
        salary_range="₹22 - ₹30 LPA",
        deadline=date.today() + timedelta(days=30),
        skills_required=["PyTorch"],
        description="Drive 2",
        status="ACTIVE",
    )
    # Drive 3: PulsePay - REVIEWING, salary "Negotiable" (malformed/unparseable)
    drive_3 = JobDrive(
        created_by_officer_id=officer.id,
        title="Backend Dev",
        company="PulsePay",
        location="Remote",
        category="Fintech",
        salary_range="Negotiable",
        deadline=date.today() + timedelta(days=10),
        skills_required=["Node.js"],
        description="Drive 3",
        status="REVIEWING",
    )
    # Drive 4: Intel - ACTIVE, salary "₹12 - ₹16 LPA"
    drive_4 = JobDrive(
        created_by_officer_id=officer.id,
        title="Hardware / Firmware",
        company="Intel",
        location="Bengaluru",
        category="Hardware",
        salary_range="₹12 - ₹16 LPA",
        deadline=date.today() + timedelta(days=20),
        skills_required=["Verilog"],
        description="Drive 4",
        status="ACTIVE",
    )
    # Drive 5: NexusCloud second drive - CLOSED (different drive, same company)
    drive_5 = JobDrive(
        created_by_officer_id=officer.id,
        title="DevOps Lead",
        company="NexusCloud",
        location="Pune",
        category="DevOps",
        salary_range="₹35 - ₹45 LPA",
        deadline=date.today() - timedelta(days=5),
        skills_required=["Kubernetes"],
        description="Drive 5",
        status="CLOSED",
    )
    # Drive 6: MegaCorp - ACTIVE, salary "₹60 - ₹80 LPA", BUT NO ONE SELECTED!
    # Must NOT affect package statistics.
    drive_6_unplaced = JobDrive(
        created_by_officer_id=officer.id,
        title="Executive Fellow",
        company="MegaCorp",
        location="Mumbai",
        category="Leadership",
        salary_range="₹60 - ₹80 LPA",
        deadline=date.today() + timedelta(days=40),
        skills_required=["Strategy"],
        description="Drive 6",
        status="ACTIVE",
    )
    db.add_all([drive_1, drive_2, drive_3, drive_4, drive_5, drive_6_unplaced])
    db.commit()
    for d in [drive_1, drive_2, drive_3, drive_4, drive_5, drive_6_unplaced]:
        db.refresh(d)

    # 5. Applications
    # Student 1 selected in Drive 1 and Drive 2 (2 offers, 1 placed student)
    app_1_1 = Application(job_id=drive_1.id, student_id=student_1.id, resume_id=res_1.id, status="SELECTED")
    app_1_2 = Application(job_id=drive_2.id, student_id=student_1.id, resume_id=res_1.id, status="SELECTED")
    # Student 2 selected in Drive 3 (Negotiable salary)
    app_2_3 = Application(job_id=drive_3.id, student_id=student_2.id, resume_id=res_2.id, status="SELECTED")
    # Student 3 rejected in Drive 1
    app_3_1 = Application(job_id=drive_1.id, student_id=student_3.id, resume_id=res_3.id, status="REJECTED")
    # Student 4 selected in Drive 4 (Intel)
    app_4_4 = Application(job_id=drive_4.id, student_id=student_4.id, resume_id=res_4.id, status="SELECTED")

    db.add_all([app_1_1, app_1_2, app_2_3, app_3_1, app_4_4])
    db.commit()

    officer_token = create_access_token({"sub": str(officer.id), "role": "placement_officer"})
    student_token = create_access_token({"sub": str(student_1.id), "role": "student"})

    app_ids = [app_1_1.id, app_1_2.id, app_2_3.id, app_3_1.id, app_4_4.id]
    resume_ids = [res_1.id, res_2.id, res_3.id, res_4.id]
    drive_ids = [drive_1.id, drive_2.id, drive_3.id, drive_4.id, drive_5.id, drive_6_unplaced.id]
    user_ids = [officer.id, student_1.id, student_2.id, student_3.id, student_4.id, student_5.id, student_6_unregistered.id]

    db.close()

    try:
        yield {
            "officer_token": officer_token,
            "student_token": student_token,
            "officer": officer,
        }
    finally:
        clean_db = SessionLocal()
        try:
            clean_db.query(Application).filter(Application.id.in_(app_ids)).delete(synchronize_session=False)
            clean_db.query(Resume).filter(Resume.id.in_(resume_ids)).delete(synchronize_session=False)
            clean_db.query(JobDrive).filter(JobDrive.id.in_(drive_ids)).delete(synchronize_session=False)
            clean_db.query(StudentProfile).filter(StudentProfile.user_id.in_(user_ids)).delete(synchronize_session=False)
            clean_db.query(PlacementOfficerProfile).filter(PlacementOfficerProfile.user_id.in_(user_ids)).delete(synchronize_session=False)
            clean_db.query(User).filter(User.id.in_(user_ids)).delete(synchronize_session=False)
            clean_db.commit()
        finally:
            clean_db.close()


# -----------------------------------------------------------------------------
# 1. Authorization & RBAC Tests
# -----------------------------------------------------------------------------


def test_analytics_placement_officer_allowed(client: TestClient, auth_tokens):
    """Verifies that an authenticated placement officer receives HTTP 200 with statistics."""
    headers = {"Authorization": f"Bearer {auth_tokens['officer_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "placementRate" in data
    assert "totalStudents" in data


def test_analytics_student_forbidden_403(client: TestClient, auth_tokens):
    """Verifies that authenticated students are rejected with HTTP 403 Forbidden."""
    headers = {"Authorization": f"Bearer {auth_tokens['student_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 403
    assert "placement officer" in response.json()["detail"].lower()


def test_analytics_unauthenticated_401(client: TestClient):
    """Verifies that unauthenticated requests receive HTTP 401 Unauthorized."""
    response = client.get("/api/v1/analytics/placement-stats")
    assert response.status_code == 401


# -----------------------------------------------------------------------------
# 2. Empty Database Tests
# -----------------------------------------------------------------------------


def test_analytics_empty_database(client: TestClient):
    """Verifies that an empty database returns zero counts, 0.0 rate, empty list, and None packages."""
    db = SessionLocal()
    # Ensure clean database state
    db.query(Application).delete(synchronize_session=False)
    db.query(Resume).delete(synchronize_session=False)
    db.query(JobDrive).delete(synchronize_session=False)
    db.query(StudentProfile).delete(synchronize_session=False)
    db.query(PlacementOfficerProfile).delete(synchronize_session=False)
    db.query(User).delete(synchronize_session=False)
    db.commit()

    suffix = uuid.uuid4().hex[:8]
    officer = User(
        email=f"empty_tpo_{suffix}@placera.edu",
        hashed_password="pw",
        role="placement_officer",
        is_active=True,
    )
    db.add(officer)
    db.commit()
    token = create_access_token({"sub": str(officer.id), "role": "placement_officer"})
    db.close()

    try:
        headers = {"Authorization": f"Bearer {token}"}
        response = client.get("/api/v1/analytics/placement-stats", headers=headers)
        assert response.status_code == 200
        data = response.json()

        # Check all required zero/empty invariants
        assert data["totalStudents"] == 0
        assert data["registeredStudents"] == 0
        assert data["placedStudents"] == 0
        assert data["placementRate"] == 0.0
        assert data["activeDrives"] == 0
        assert data["partnerCompanies"] == 0
        assert data["offersMade"] == 0
        assert data["departmentBreakdown"] == []

        # Package data must not be fabricated
        assert data["averagePackage"] is None
        assert data["medianPackage"] is None
        assert data["highestPackage"] is None

        # Legacy compatibility keys
        assert data["total_students"] == 0
        assert data["total_placed"] == 0
        assert data["placement_rate"] == 0.0
        assert data["active_drives"] == 0
        assert data["average_ctc"] is None
        assert data["highest_ctc"] is None
    finally:
        clean_db = SessionLocal()
        clean_db.query(User).filter(User.id == officer.id).delete(synchronize_session=False)
        clean_db.commit()
        clean_db.close()


# -----------------------------------------------------------------------------
# 3. Aggregated KPI Counts & Calculations
# -----------------------------------------------------------------------------


def test_analytics_kpi_counts_and_placement_rate(client: TestClient, analytics_seed_data):
    """Verifies student counts, placed counts, offers made, and rate calculations."""
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()

    # In seed data:
    # 6 student users created (5 with profile, 1 unregistered)
    assert data["totalStudents"] == 6
    assert data["registeredStudents"] == 5

    # Placed students: Student 1 (CS), Student 2 (CS), Student 4 (ECE) = 3 placed students
    # (Student 1 has 2 SELECTED offers, but deduplicated to 1)
    assert data["placedStudents"] == 3

    # Total offers made: Student 1 (2 offers) + Student 2 (1 offer) + Student 4 (1 offer) = 4 offers
    assert data["offersMade"] == 4

    # Placement rate = (placedStudents / registeredStudents) * 100 = (3 / 5) * 100 = 60.0%
    assert data["placementRate"] == 60.0
    assert data["placement_rate"] == 60.0


# -----------------------------------------------------------------------------
# 4. Active Drives & Distinct Partner Companies
# -----------------------------------------------------------------------------


def test_analytics_active_drives_and_partner_companies(client: TestClient, analytics_seed_data):
    """Verifies that only ACTIVE drives are counted, and company names are distinct."""
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()

    # Drives in seed data:
    # 1. NexusCloud (ACTIVE)
    # 2. NeuralMatrix (ACTIVE)
    # 3. PulsePay (REVIEWING)
    # 4. Intel (ACTIVE)
    # 5. NexusCloud (CLOSED)
    # 6. MegaCorp (ACTIVE)
    # Total ACTIVE drives = 4
    assert data["activeDrives"] == 4
    assert data["active_drives"] == 4

    # Distinct partner companies across all drives:
    # NexusCloud, NeuralMatrix, PulsePay, Intel, MegaCorp = 5 distinct companies
    assert data["partnerCompanies"] == 5


# -----------------------------------------------------------------------------
# 5. Department Breakdown & Offer Deduplication
# -----------------------------------------------------------------------------


def test_analytics_department_breakdown_deduplication(client: TestClient, analytics_seed_data):
    """Verifies department breakdown aggregates correctly and deduplicates placed students."""
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()

    breakdown = data["departmentBreakdown"]
    assert len(breakdown) == 2

    # Map by department name for verified assertions
    dept_map = {item["dept"]: item for item in breakdown}

    # Computer Science: 3 registered students (Student 1, Student 2, Student 3)
    # Placed: Student 1 (2 offers), Student 2 (1 offer) -> 2 placed students!
    cs = dept_map["Computer Science"]
    assert cs["total"] == 3
    assert cs["placed"] == 2
    # Rate: (2 / 3) * 100 = 66.7%
    assert cs["rate"] == 66.7
    # CS avgLpa: Student 1 has Drive 1 (mid=21.0) and Drive 2 (mid=26.0).
    # Student 2 has Drive 3 (Negotiable -> ignored).
    # Average CS midpoint: (21.0 + 26.0) / 2 = 23.5 LPA
    assert cs["avgLpa"] == 23.5

    # Electronics: 2 registered students (Student 4, Student 5)
    # Placed: Student 4 (1 offer) -> 1 placed student
    ece = dept_map["Electronics"]
    assert ece["total"] == 2
    assert ece["placed"] == 1
    # Rate: (1 / 2) * 100 = 50.0%
    assert ece["rate"] == 50.0
    # ECE avgLpa: Student 4 has Drive 4 (12-16 LPA, mid=14.0) -> 14.0 LPA
    assert ece["avgLpa"] == 14.0


# -----------------------------------------------------------------------------
# 6. Package Metrics & Unselected Drive Exclusion
# -----------------------------------------------------------------------------


def test_analytics_package_metrics_safeguards(client: TestClient, analytics_seed_data):
    """Verifies package estimates derive only from drives with selected applicants.

    MegaCorp (₹60 - ₹80 LPA) has no selected applicants and must be excluded.
    Selected drives with parseable salaries:
    - Drive 1 (NexusCloud): ₹18 - ₹24 LPA (mid=21.0, max=24.0)
    - Drive 2 (NeuralMatrix): ₹22 - ₹30 LPA (mid=26.0, max=30.0)
    - Drive 4 (Intel): ₹12 - ₹16 LPA (mid=14.0, max=16.0)
    Drive 3 (PulsePay): 'Negotiable' -> safely ignored.
    """
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()

    # Midpoints: [21.0, 26.0, 14.0]
    # Average: (21.0 + 26.0 + 14.0) / 3 = 61.0 / 3 = 20.333... -> 20.3 LPA
    # Median: sorted [14.0, 21.0, 26.0] -> 21.0 LPA
    # Highest: max bounds [24.0, 30.0, 16.0] -> 30.0 LPA (NOT MegaCorp's 80 LPA!)
    assert data["highestPackage"] == "₹30.0 LPA (est.)"
    assert data["averagePackage"] == "₹20.3 LPA (est.)"
    assert data["medianPackage"] == "₹21.0 LPA (est.)"

    # Legacy keys
    assert data["highest_ctc"] == "₹30.0 LPA (est.)"
    assert data["average_ctc"] == "₹20.3 LPA (est.)"


# -----------------------------------------------------------------------------
# 7. Frontend Response Contract Verification
# -----------------------------------------------------------------------------


def test_analytics_response_contract_full(client: TestClient, analytics_seed_data):
    """Validates complete contract structure expected by PlacementDashboard.jsx and API."""
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}
    response = client.get("/api/v1/analytics/placement-stats", headers=headers)
    assert response.status_code == 200
    data = response.json()

    # 1. Primary camelCase contract
    camel_keys = [
        "placementRate",
        "placedStudents",
        "registeredStudents",
        "totalStudents",
        "activeDrives",
        "partnerCompanies",
        "offersMade",
        "departmentBreakdown",
        "averagePackage",
        "medianPackage",
        "highestPackage",
    ]
    for key in camel_keys:
        assert key in data, f"Missing required camelCase key: {key}"

    # 2. Legacy snake_case compatibility keys
    legacy_keys = [
        "placement_rate",
        "total_placed",
        "total_students",
        "active_drives",
        "average_ctc",
        "highest_ctc",
    ]
    for key in legacy_keys:
        assert key in data, f"Missing required legacy key: {key}"

    # 3. Department breakdown item schema
    assert isinstance(data["departmentBreakdown"], list)
    dept_item_keys = ["dept", "total", "placed", "rate", "avgLpa"]
    for dept_item in data["departmentBreakdown"]:
        for k in dept_item_keys:
            assert k in dept_item, f"Missing department item key: {k}"


# -----------------------------------------------------------------------------
# 8. Salary Range Regex & Unit Tests
# -----------------------------------------------------------------------------


def test_parse_salary_range_unit():
    """Validates parser handles various standard, malformed, and currency formats."""
    # Range formats
    assert parse_salary_range("₹18 - ₹24 LPA") == (18.0, 24.0, 21.0)
    assert parse_salary_range("18 - 24 LPA") == (18.0, 24.0, 21.0)
    assert parse_salary_range("₹22.5 - ₹30.5 LPA") == (22.5, 30.5, 26.5)

    # Single number formats
    assert parse_salary_range("₹50 LPA") == (50.0, 50.0, 50.0)
    assert parse_salary_range("15 LPA") == (15.0, 15.0, 15.0)

    # Raw INR conversions (>= 50,000 converted to LPA)
    assert parse_salary_range("10,00,000 - 12,00,000") == (10.0, 12.0, 11.0)
    assert parse_salary_range("1500000") == (15.0, 15.0, 15.0)

    # Batch/Year string ignoring (calendar year 2026 ignored)
    assert parse_salary_range("₹12 - ₹16 LPA (Batch of 2026)") == (12.0, 16.0, 14.0)

    # Unparseable, missing, or malformed strings
    assert parse_salary_range("Negotiable") is None
    assert parse_salary_range("Not Disclosed") is None
    assert parse_salary_range("Confidential") is None
    assert parse_salary_range("") is None
    assert parse_salary_range(None) is None
    assert parse_salary_range("TBD") is None


# -----------------------------------------------------------------------------
# 9. Placement Activity Stream Tests
# -----------------------------------------------------------------------------


def test_recent_activity_returns_latest_applications(client: TestClient, analytics_seed_data):
    """Verifies that an authorized placement officer can retrieve recent candidate applications."""
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}
    response = client.get("/api/v1/analytics/recent-activity", headers=headers)
    assert response.status_code == 200
    data = response.json()

    assert isinstance(data, list)
    # analytics_seed_data provisions 5 applications
    assert len(data) == 5

    required_fields = {"id", "name", "department", "targetJob", "status", "appliedDate", "timestamp"}
    for item in data:
        assert required_fields.issubset(item.keys()), f"Missing fields in activity item: {item}"
        assert item["name"] in ["Aarav Sharma", "Ananya Iyer", "Rohan Verma", "Kavya Nair"]
        assert item["department"] in ["Computer Science", "Electronics"]
        assert item["targetJob"] in ["Cloud Engineer", "AI Engineer", "Backend Dev", "Hardware / Firmware"]
        assert item["status"] in ["Selected", "Rejected", "Under Review", "Shortlisted", "Interview Scheduled"]
        assert item["timestamp"] is not None

    # Verify deterministic ordering by timestamp descending
    timestamps = [item["timestamp"] for item in data]
    assert timestamps == sorted(timestamps, reverse=True)


def test_recent_activity_student_denied(client: TestClient, auth_tokens):
    """Verifies that students are denied with HTTP 403 and unauthenticated users with HTTP 401."""
    # 1. Student access rejected with HTTP 403 Forbidden
    headers = {"Authorization": f"Bearer {auth_tokens['student_token']}"}
    response = client.get("/api/v1/analytics/recent-activity", headers=headers)
    assert response.status_code == 403
    assert "placement officer" in response.json()["detail"].lower()

    # 2. Unauthenticated access rejected with HTTP 401 Unauthorized
    unauth_response = client.get("/api/v1/analytics/recent-activity")
    assert unauth_response.status_code == 401


def test_recent_activity_empty_database(client: TestClient, auth_tokens):
    """Verifies that when no applications exist, an empty list is returned safely."""
    db = SessionLocal()
    db.query(Application).delete(synchronize_session=False)
    db.commit()
    db.close()

    headers = {"Authorization": f"Bearer {auth_tokens['officer_token']}"}
    response = client.get("/api/v1/analytics/recent-activity", headers=headers)
    assert response.status_code == 200
    assert response.json() == []


# -----------------------------------------------------------------------------
# 10. Cohort & Department Filtering Tests
# -----------------------------------------------------------------------------


def test_analytics_graduation_year_filter(client: TestClient, analytics_seed_data):
    """Verifies that graduation_year query parameter filters analytics consistently."""
    headers = {"Authorization": f"Bearer {analytics_seed_data['officer_token']}"}

    # 1. Matching batch: 2026 (all 5 profiled students belong to 2026)
    res_2026 = client.get("/api/v1/analytics/placement-stats?graduation_year=2026", headers=headers)
    assert res_2026.status_code == 200
    data_2026 = res_2026.json()
    assert data_2026["registeredStudents"] == 5
    assert data_2026["totalStudents"] == 5
    assert data_2026["placedStudents"] == 3
    assert data_2026["offersMade"] == 4
    assert data_2026["placementRate"] == 60.0
    assert len(data_2026["departmentBreakdown"]) == 2

    # 2. Non-matching batch: 2029 (no students exist in 2029 cohort)
    res_2029 = client.get("/api/v1/analytics/placement-stats?graduation_year=2029", headers=headers)
    assert res_2029.status_code == 200
    data_2029 = res_2029.json()
    assert data_2029["registeredStudents"] == 0
    assert data_2029["totalStudents"] == 0
    assert data_2029["placedStudents"] == 0
    assert data_2029["offersMade"] == 0
    assert data_2029["placementRate"] == 0.0
    assert data_2029["departmentBreakdown"] == []
    assert data_2029["averagePackage"] is None

    # 3. Department filter: Computer Science (3 registered students, 2 placed, 3 offers)
    res_cs = client.get("/api/v1/analytics/placement-stats?department=Computer%20Science", headers=headers)
    assert res_cs.status_code == 200
    data_cs = res_cs.json()
    assert data_cs["registeredStudents"] == 3
    assert data_cs["totalStudents"] == 3
    assert data_cs["placedStudents"] == 2
    assert data_cs["offersMade"] == 3
    assert data_cs["placementRate"] == 66.7
    assert len(data_cs["departmentBreakdown"]) == 1
    assert data_cs["departmentBreakdown"][0]["dept"] == "Computer Science"

    # 4. Combined cohort & department filter: 2026 Electronics (2 registered students, 1 placed, 1 offer)
    res_ece = client.get(
        "/api/v1/analytics/placement-stats?graduation_year=2026&department=Electronics",
        headers=headers,
    )
    assert res_ece.status_code == 200
    data_ece = res_ece.json()
    assert data_ece["registeredStudents"] == 2
    assert data_ece["placedStudents"] == 1
    assert data_ece["offersMade"] == 1
    assert data_ece["placementRate"] == 50.0
    assert len(data_ece["departmentBreakdown"]) == 1
    assert data_ece["departmentBreakdown"][0]["dept"] == "Electronics"
