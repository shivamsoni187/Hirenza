import os
import sys
import unittest
import uuid
from pathlib import Path

backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.db.session import Base, get_db
from app.models.matching import JobDrive, MatchReport, Resume, StudentProfile
from app.modules.matching.service import calculate_and_save_match
from main import app

class TestMatchingEngine(unittest.TestCase):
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

    def tearDown(self):
        self.db.rollback()
        # Clean test records
        self.db.query(MatchReport).delete()
        self.db.query(Resume).delete()
        self.db.query(JobDrive).delete()
        self.db.query(StudentProfile).delete()
        self.db.commit()
        self.db.close()

    def test_matching_score_with_exact_skill_overlap(self):
        """Verify 100% skills score when resume contains all required skills."""
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(
            id=job_id,
            title="Software Development Engineer - I",
            company="NexusCloud",
            min_cgpa=8.0,
            skills_required=["Python", "FastAPI", "React"],
        )
        student = StudentProfile(
            id=student_id,
            name="Aarav Sharma",
            email=f"aarav_{student_id[:8]}@placera.edu",
            cgpa=9.0,
        )
        resume = Resume(
            student_id=student_id,
            filename="resume.pdf",
            is_active=True,
            extracted_skills=["python", "fastapi", "react", "git"],
        )
        self.db.add_all([job, student, resume])
        self.db.commit()

        report = calculate_and_save_match(self.db, job_id=uuid.UUID(job_id), student_id=uuid.UUID(student_id))

        self.assertEqual(report.skills_match, 100.0)
        self.assertEqual(report.academic_fit, 95.0)
        # 100.0 * 0.70 + 95.0 * 0.30 = 70.0 + 28.5 = 98.5
        self.assertEqual(report.overall_match_score, 98.5)
        self.assertEqual(len(report.missing_keywords), 0)
        self.assertEqual(set(report.matching_keywords), {"Python", "FastAPI", "React"})
        self.assertTrue(report.is_latest)

    def test_missing_keywords_and_partial_skills_score(self):
        """Verify missing keywords and partial score calculation."""
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(
            id=job_id,
            title="AI Engineer",
            company="NeuralMatrix",
            min_cgpa=8.0,
            skills_required=["Python", "PyTorch", "LangChain", "Vector DBs"],
        )
        student = StudentProfile(
            id=student_id,
            name="Candidate Two",
            email=f"cand2_{student_id[:8]}@placera.edu",
            cgpa=8.5,
        )
        resume = Resume(
            student_id=student_id,
            filename="resume.pdf",
            is_active=True,
            extracted_skills=["Python", "Vector DBs"],
        )
        self.db.add_all([job, student, resume])
        self.db.commit()

        report = calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)

        # 2 out of 4 skills match = 50.0%
        self.assertEqual(report.skills_match, 50.0)
        self.assertEqual(set(report.matching_keywords), {"Python", "Vector DBs"})
        self.assertEqual(set(report.missing_keywords), {"PyTorch", "LangChain"})
        # Academic fit: cgpa 8.5 >= 8.0 -> 95.0
        # Overall: 50.0 * 0.70 + 95.0 * 0.30 = 35.0 + 28.5 = 63.5
        self.assertEqual(report.overall_match_score, 63.5)

    def test_academic_fit_below_minimum_cgpa(self):
        """Verify academic fit score when student CGPA is below minimum requirement."""
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(
            id=job_id,
            title="Backend Dev",
            company="CloudCorp",
            min_cgpa=8.0,
            skills_required=["Python"],
        )
        student = StudentProfile(
            id=student_id,
            name="Candidate Three",
            email=f"cand3_{student_id[:8]}@placera.edu",
            cgpa=6.0,  # Below 8.0: (6.0 / 8.0) * 90.0 = 67.5
        )
        resume = Resume(
            student_id=student_id,
            filename="resume.pdf",
            is_active=True,
            extracted_skills=["Python"],
        )
        self.db.add_all([job, student, resume])
        self.db.commit()

        report = calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)
        self.assertEqual(report.academic_fit, 67.5)

    def test_latest_report_persistence_and_previous_deactivation(self):
        """Verify that running calculate_and_save_match sets previous reports to is_latest=False."""
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(id=job_id, title="Job", company="Co", skills_required=["Python"])
        student = StudentProfile(id=student_id, name="Student", email=f"s_{student_id[:8]}@test.edu", cgpa=8.0)
        resume = Resume(student_id=student_id, filename="resume.pdf", is_active=True, extracted_skills=["Python"])
        self.db.add_all([job, student, resume])
        self.db.commit()

        # First calculation
        report1 = calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)
        self.assertTrue(report1.is_latest)

        # Second calculation
        report2 = calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)
        self.assertTrue(report2.is_latest)

        # Reload report1 from DB
        self.db.refresh(report1)
        self.assertFalse(report1.is_latest)

        total_reports = self.db.query(MatchReport).filter(MatchReport.job_id == job_id, MatchReport.student_id == student_id).count()
        self.assertEqual(total_reports, 2)

    def test_get_match_report_endpoint(self):
        """Test GET /api/v1/matches/report endpoint calculation, persistence, and response structure."""
        job_id = str(uuid.uuid4())
        candidate_id = str(uuid.uuid4())

        job = JobDrive(
            id=job_id,
            title="Full Stack Engineer",
            company="Tech Corp",
            min_cgpa=7.5,
            skills_required=["FastAPI", "React", "PostgreSQL"],
        )
        student = StudentProfile(
            id=candidate_id,
            name="Alice",
            email=f"alice_{candidate_id[:8]}@placera.edu",
            cgpa=8.5,
        )
        resume = Resume(
            student_id=candidate_id,
            filename="alice_resume.pdf",
            is_active=True,
            extracted_skills=["FastAPI", "React"],
        )
        self.db.add_all([job, student, resume])
        self.db.commit()

        # Call endpoint
        response = self.client.get(f"/api/v1/matches/report?job_id={job_id}&candidate_id={candidate_id}")
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertEqual(data["job_id"], job_id)
        self.assertEqual(data["candidate_id"], candidate_id)
        self.assertAlmostEqual(data["skills_match"], (2 / 3) * 100, places=1)
        self.assertIn("PostgreSQL", data["missing_keywords"])
        self.assertIn("FastAPI", data["matching_keywords"])

        # Second call should fetch the existing persisted report
        response2 = self.client.get(f"/api/v1/matches/report?job_id={job_id}&candidate_id={candidate_id}")
        self.assertEqual(response2.status_code, 200)
        self.assertEqual(response2.json()["overall_match_score"], data["overall_match_score"])

    def test_invalid_uuid_handling(self):
        """Verify endpoint returns 422 for non-UUID parameter formats."""
        response = self.client.get("/api/v1/matches/report?job_id=not-a-uuid&candidate_id=also-invalid")
        self.assertEqual(response.status_code, 422)

    def test_case_insensitive_matching_and_duplicate_skills(self):
        """Verify whitespace normalization, case-insensitive comparison, and deduplication of skills."""
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(
            id=job_id,
            title="DevOps Engineer",
            company="InfraCloud",
            min_cgpa=7.0,
            # Duplicate skills with differing whitespace and casing
            skills_required=["Docker", "  docker  ", "KUBERNETES", "Kubernetes", "  Terraform  "],
        )
        student = StudentProfile(
            id=student_id,
            name="Dev Candidate",
            email=f"dev_{student_id[:8]}@placera.edu",
            cgpa=8.0,
        )
        resume = Resume(
            student_id=student_id,
            filename="resume.pdf",
            is_active=True,
            # Resume has lowercased and padded skills
            extracted_skills=["  docker  ", "kubernetes", "python"],
        )
        self.db.add_all([job, student, resume])
        self.db.commit()

        report = calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)

        # Unique job skills are Docker, KUBERNETES, Terraform (total = 3)
        # Matched: Docker, KUBERNETES (2) -> 2/3 = 66.67%
        self.assertAlmostEqual(report.skills_match, (2 / 3) * 100, places=1)
        self.assertEqual(len(report.matching_keywords), 2)
        self.assertEqual(len(report.missing_keywords), 1)
        self.assertIn("Terraform", report.missing_keywords)

    def test_empty_required_skills_and_zero_min_cgpa(self):
        """Verify safe handling of empty required skills (no division by zero) and zero minimum CGPA."""
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(
            id=job_id,
            title="General Trainee",
            company="OpenOrg",
            min_cgpa=0.0,
            skills_required=[],
        )
        student = StudentProfile(
            id=student_id,
            name="Fresh Graduate",
            email=f"fresh_{student_id[:8]}@placera.edu",
            cgpa=7.2,
        )
        resume = Resume(
            student_id=student_id,
            filename="fresh_resume.pdf",
            is_active=True,
            extracted_skills=["Communication", "Problem Solving"],
        )
        self.db.add_all([job, student, resume])
        self.db.commit()

        report = calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)

        # Empty skills -> 100.0%
        self.assertEqual(report.skills_match, 100.0)
        # min_cgpa <= 0 -> 95.0%
        self.assertEqual(report.academic_fit, 95.0)
        self.assertEqual(report.overall_match_score, (100.0 * 0.70) + (95.0 * 0.30))
        self.assertEqual(report.matching_keywords, [])
        self.assertEqual(report.missing_keywords, [])

    def test_missing_job_student_and_resume_errors(self):
        """Verify calculate_and_save_match raises 404 for missing entities."""
        from fastapi import HTTPException
        valid_id = str(uuid.uuid4())
        missing_id = str(uuid.uuid4())

        # 1. Missing job
        with self.assertRaises(HTTPException) as ctx:
            calculate_and_save_match(self.db, job_id=missing_id, student_id=valid_id)
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("JobDrive not found", ctx.exception.detail)

        # 2. Existing job, but missing student
        job = JobDrive(id=valid_id, title="Job", company="Co", skills_required=["Python"])
        self.db.add(job)
        self.db.commit()

        with self.assertRaises(HTTPException) as ctx:
            calculate_and_save_match(self.db, job_id=valid_id, student_id=missing_id)
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("StudentProfile not found", ctx.exception.detail)

        # 3. Existing student without active resume
        student = StudentProfile(id=missing_id, name="No Resume Student", email="no_resume@test.edu", cgpa=8.0)
        self.db.add(student)
        self.db.commit()

        with self.assertRaises(HTTPException) as ctx:
            calculate_and_save_match(self.db, job_id=valid_id, student_id=missing_id)
        self.assertEqual(ctx.exception.status_code, 404)
        self.assertIn("No active Resume found", ctx.exception.detail)

    def test_get_match_report_authorization_privacy(self):
        """Verify student cannot access another candidate's match report (HTTP 403)."""
        job_id = str(uuid.uuid4())
        cand_a_id = str(uuid.uuid4())
        cand_b_id = str(uuid.uuid4())

        student_a = StudentProfile(id=cand_a_id, name="Student A", email="a@placera.edu", cgpa=8.0)
        student_b = StudentProfile(id=cand_b_id, name="Student B", email="b@placera.edu", cgpa=8.5)
        self.db.add_all([student_a, student_b])
        self.db.commit()

        # Student A authenticates with Bearer token matching student_a.id, but requests student B's report
        headers = {"Authorization": f"Bearer {cand_a_id}"}
        response = self.client.get(
            f"/api/v1/matches/report?job_id={job_id}&candidate_id={cand_b_id}",
            headers=headers,
        )
        self.assertEqual(response.status_code, 403)
        self.assertIn("confidential", response.json()["detail"].lower())

    def test_matching_service_class(self):
        """Verify MatchingService class facade executes calculate_and_save_match correctly."""
        from app.modules.matching.service import MatchingService
        job_id = str(uuid.uuid4())
        student_id = str(uuid.uuid4())

        job = JobDrive(id=job_id, title="QA", company="TestCo", skills_required=["Python"])
        student = StudentProfile(id=student_id, name="User", email=f"u_{student_id[:8]}@placera.edu", cgpa=8.0)
        resume = Resume(student_id=student_id, filename="resume.pdf", is_active=True, extracted_skills=["Python"])
        self.db.add_all([job, student, resume])
        self.db.commit()

        report = MatchingService.calculate_and_save_match(self.db, job_id=job_id, student_id=student_id)
        self.assertEqual(report.skills_match, 100.0)
        self.assertTrue(report.is_latest)

if __name__ == "__main__":
    unittest.main()


