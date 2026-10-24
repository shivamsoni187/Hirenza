import os
import sys
import unittest
import uuid
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.core.security import create_access_token
from app.db.session import Base, get_db
from app.modules.jobs.models import JobDrive
from app.modules.matching.models import MatchReport
from app.modules.matching.service import MatchingService, calculate_and_save_match
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User
from main import app


class TestMatchingEngine(unittest.TestCase):
    _student_count = 100

    @classmethod
    def setUpClass(cls):
        # Create an in-memory SQLite database with StaticPool for isolated testing
        cls.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        cls.TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=cls.engine)
        Base.metadata.create_all(bind=cls.engine)

        def override_get_db():
            db = cls.TestingSessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        cls.client = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=cls.engine)

    def setUp(self):
        self.db = self.TestingSessionLocal()

        # Provision a placement officer for creating JobDrives
        self.officer_user = User(
            id=uuid.uuid4(),
            email=f"officer_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="hashed_pw_test",
            role="placement_officer",
            is_active=True,
        )
        self.db.add(self.officer_user)
        self.db.commit()

        self.officer_profile = PlacementOfficerProfile(
            user_id=self.officer_user.id,
            full_name="Officer Sharma",
            college="Placera University",
            department="Placement Cell",
            title="Head of Placements",
        )
        self.db.add(self.officer_profile)
        self.db.commit()

        self.officer_token = create_access_token(data={"sub": str(self.officer_user.id), "role": "placement_officer"})
        self.officer_headers = {"Authorization": f"Bearer {self.officer_token}"}

    def tearDown(self):
        self.db.rollback()
        # Clean test records
        self.db.query(MatchReport).delete()
        self.db.query(Resume).delete()
        self.db.query(JobDrive).delete()
        self.db.query(StudentProfile).delete()
        self.db.query(PlacementOfficerProfile).delete()
        self.db.query(User).delete()
        self.db.commit()
        self.db.close()

    def _create_student_with_resume(
        self,
        skills: list,
        cgpa: float = 8.5,
        email_prefix: str = "student",
    ):
        """Helper to create a valid student User, StudentProfile, and parsed Resume."""
        user = User(
            id=uuid.uuid4(),
            email=f"{email_prefix}_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="hashed_pw_test",
            role="student",
            is_active=True,
        )
        self.db.add(user)
        self.db.commit()

        TestMatchingEngine._student_count += 1
        adm_suffix = f"{TestMatchingEngine._student_count % 900 + 100:03d}"

        profile = StudentProfile(
            user_id=user.id,
            full_name="Aarav Sharma",
            college="Placera University",
            department="Computer Science & Engineering",
            graduation_year=2026,
            admission_number=f"2024BTCS{adm_suffix}",
            cgpa=Decimal(str(cgpa)),
            target_role="Software Engineer",
            readiness_score=85,
        )
        self.db.add(profile)

        resume = Resume(
            id=uuid.uuid4(),
            student_id=user.id,
            file_name="resume.pdf",
            storage_key=f"resumes/{uuid.uuid4()}.pdf",
            file_size_bytes=2048,
            mime_type="application/pdf",
            parse_status="PARSED",
            extracted_skills=skills,
            detected_cgpa=Decimal(str(cgpa)),
        )
        self.db.add(resume)
        self.db.commit()
        return user, profile, resume

    def _create_job_drive(
        self,
        title: str = "Software Development Engineer - I",
        skills: list = None,
        min_cgpa: float = 7.5,
    ):
        """Helper to create a valid JobDrive."""
        if skills is None:
            skills = ["Python", "FastAPI", "React"]
        job = JobDrive(
            id=uuid.uuid4(),
            created_by_officer_id=self.officer_user.id,
            title=title,
            company="NexusCloud",
            location="Bangalore",
            category="Software Engineering",
            salary_range="12-18 LPA",
            min_cgpa=Decimal(str(min_cgpa)),
            deadline=date.today() + timedelta(days=30),
            skills_required=skills,
            description="Build scalable microservices and real-time dashboard interfaces.",
            status="ACTIVE",
        )
        self.db.add(job)
        self.db.commit()
        return job

    def test_matching_score_with_exact_skill_overlap(self):
        """Verify 100% skills score when resume contains all required skills."""
        user, profile, resume = self._create_student_with_resume(
            skills=["python", "fastapi", "react", "git"],
            cgpa=9.0,
        )
        job = self._create_job_drive(
            skills=["Python", "FastAPI", "React"],
            min_cgpa=8.0,
        )

        report = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)

        self.assertEqual(float(report.skills_match), 100.0)
        self.assertEqual(float(report.academic_fit), 95.0)
        self.assertEqual(len(report.missing_keywords), 0)
        self.assertEqual(set(report.matching_keywords), {"Python", "FastAPI", "React"})
        self.assertTrue(report.is_latest)

    def test_missing_keywords_and_partial_skills_score(self):
        """Verify missing keywords and partial score calculation."""
        user, profile, resume = self._create_student_with_resume(
            skills=["Python", "Vector DBs"],
            cgpa=8.5,
        )
        job = self._create_job_drive(
            title="AI Engineer",
            skills=["Python", "PyTorch", "LangChain", "Vector DBs"],
            min_cgpa=8.0,
        )

        report = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)

        # 2 out of 4 skills match = 50.0%
        self.assertEqual(float(report.skills_match), 50.0)
        self.assertEqual(set(report.matching_keywords), {"Python", "Vector DBs"})
        self.assertEqual(set(report.missing_keywords), {"PyTorch", "LangChain"})
        self.assertEqual(float(report.academic_fit), 95.0)

    def test_academic_fit_below_minimum_cgpa(self):
        """Verify academic fit score when student CGPA is below minimum requirement."""
        user, profile, resume = self._create_student_with_resume(
            skills=["Python"],
            cgpa=6.0,
        )
        job = self._create_job_drive(
            skills=["Python"],
            min_cgpa=8.0,
        )

        report = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)
        # 6.0 / 8.0 * 85.0 = 63.75
        self.assertAlmostEqual(float(report.academic_fit), 63.75, places=1)

    def test_latest_report_persistence_and_previous_deactivation(self):
        """Verify that running calculate_and_save_match sets previous reports to is_latest=False."""
        user, profile, resume = self._create_student_with_resume(skills=["Python"])
        job = self._create_job_drive(skills=["Python"])

        # First calculation
        report1 = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)
        self.assertTrue(report1.is_latest)

        # Second calculation
        report2 = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)
        self.assertTrue(report2.is_latest)

        # Reload report1 from DB
        self.db.refresh(report1)
        self.assertFalse(report1.is_latest)

        total_reports = self.db.query(MatchReport).filter(
            MatchReport.job_id == job.id,
            MatchReport.student_id == user.id,
        ).count()
        self.assertEqual(total_reports, 2)

    def test_get_match_report_endpoint(self):
        """Test GET /api/v1/matches/report endpoint calculation, persistence, and response structure."""
        user, profile, resume = self._create_student_with_resume(skills=["FastAPI", "React"])
        job = self._create_job_drive(skills=["FastAPI", "React", "PostgreSQL"])

        token = create_access_token(data={"sub": str(user.id), "role": "student"})
        headers = {"Authorization": f"Bearer {token}"}

        # Call endpoint as authenticated student
        response = self.client.get(
            f"/api/v1/matches/report?job_id={job.id}&candidate_id={user.id}",
            headers=headers,
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertEqual(data["job_id"], str(job.id))
        self.assertEqual(data["candidate_id"], str(user.id))
        self.assertAlmostEqual(data["skills_match"], (2 / 3) * 100, places=1)
        self.assertIn("PostgreSQL", data["missing_keywords"])
        self.assertIn("FastAPI", data["matching_keywords"])

        # Second call should fetch the existing persisted report
        response2 = self.client.get(
            f"/api/v1/matches/report?job_id={job.id}&candidate_id={user.id}",
            headers=headers,
        )
        self.assertEqual(response2.status_code, 200)
        self.assertEqual(response2.json()["overall_match_score"], data["overall_match_score"])

    def test_invalid_uuid_handling(self):
        """Verify endpoint returns 422 for non-UUID parameter formats."""
        user, profile, resume = self._create_student_with_resume(skills=["Python"])
        token = create_access_token(data={"sub": str(user.id), "role": "student"})
        headers = {"Authorization": f"Bearer {token}"}

        response = self.client.get(
            "/api/v1/matches/report?job_id=not-a-uuid&candidate_id=also-invalid",
            headers=headers,
        )
        self.assertEqual(response.status_code, 422)

    def test_case_insensitive_matching_and_duplicate_skills(self):
        """Verify whitespace normalization, case-insensitive comparison, and deduplication of skills."""
        user, profile, resume = self._create_student_with_resume(
            skills=["  docker  ", "kubernetes", "python"],
        )
        job = self._create_job_drive(
            skills=["Docker", "  docker  ", "KUBERNETES", "Kubernetes", "  Terraform  "],
        )

        report = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)

        # Unique job skills are Docker, KUBERNETES, Terraform (total = 3)
        # Matched: Docker, KUBERNETES (2) -> 2/3 = 66.67%
        self.assertAlmostEqual(float(report.skills_match), (2 / 3) * 100, places=1)
        self.assertEqual(len(report.matching_keywords), 2)
        self.assertEqual(len(report.missing_keywords), 1)
        self.assertIn("Terraform", report.missing_keywords)

    def test_empty_required_skills_and_zero_min_cgpa(self):
        """Verify safe handling of empty required skills and zero minimum CGPA."""
        user, profile, resume = self._create_student_with_resume(
            skills=["Communication", "Problem Solving"],
            cgpa=7.2,
        )
        job = self._create_job_drive(
            skills=[],
            min_cgpa=0.0,
        )

        report = calculate_and_save_match(self.db, job_id=job.id, student_id=user.id)

        self.assertEqual(float(report.skills_match), 100.0)
        self.assertEqual(float(report.academic_fit), 95.0)
        self.assertEqual(report.matching_keywords, [])
        self.assertEqual(report.missing_keywords, [])

    def test_missing_job_student_and_resume_errors(self):
        """Verify calculate_and_save_match raises 404 for missing entities."""
        from fastapi import HTTPException
        valid_id = uuid.uuid4()
        missing_id = uuid.uuid4()

        # 1. Missing job
        with self.assertRaises(HTTPException) as ctx:
            calculate_and_save_match(self.db, job_id=missing_id, student_id=valid_id)
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("Job drive not found", ctx.exception.detail)

        # 2. Existing job, but missing student
        job = self._create_job_drive(skills=["Python"])

        with self.assertRaises(HTTPException) as ctx:
            calculate_and_save_match(self.db, job_id=job.id, student_id=missing_id)
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("Student account not found", ctx.exception.detail)

        # 3. Existing student without resume
        no_resume_user = User(
            id=uuid.uuid4(),
            email=f"no_res_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="pw",
            role="student",
            is_active=True,
        )
        self.db.add(no_resume_user)
        self.db.commit()

        with self.assertRaises(HTTPException) as ctx:
            calculate_and_save_match(self.db, job_id=job.id, student_id=no_resume_user.id)
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("No resume found", ctx.exception.detail)

    def test_get_match_report_authorization_privacy(self):
        """Verify student cannot access another candidate's match report (HTTP 403)."""
        cand_a, _, _ = self._create_student_with_resume(skills=["Python"], email_prefix="cand_a")
        cand_b, _, _ = self._create_student_with_resume(skills=["Python"], email_prefix="cand_b")
        job = self._create_job_drive(skills=["Python"])

        # Student A authenticates with their token, but requests student B's report
        token_a = create_access_token(data={"sub": str(cand_a.id), "role": "student"})
        headers = {"Authorization": f"Bearer {token_a}"}

        response = self.client.get(
            f"/api/v1/matches/report?job_id={job.id}&candidate_id={cand_b.id}",
            headers=headers,
        )
        self.assertEqual(response.status_code, 403)
        self.assertIn("confidential", response.json()["detail"].lower())

        # Placement officer CAN access candidate B's report
        officer_response = self.client.get(
            f"/api/v1/matches/report?job_id={job.id}&candidate_id={cand_b.id}",
            headers=self.officer_headers,
        )
        self.assertEqual(officer_response.status_code, 200)

    def test_matching_service_class(self):
        """Verify MatchingService class facade executes calculate_match correctly."""
        user, profile, resume = self._create_student_with_resume(skills=["Python"])
        job = self._create_job_drive(skills=["Python"])

        report = MatchingService.calculate_match(self.db, job_id=job.id, student_id=user.id)
        self.assertEqual(float(report.skills_match), 100.0)
        self.assertTrue(report.is_latest)


if __name__ == "__main__":
    unittest.main()
