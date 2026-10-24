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
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool
from app.core.security import create_access_token
from app.db.session import Base, get_db
from app.modules.jobs.models import JobDrive
from app.modules.resumes.models import Resume
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User
from main import app


class TestStudentSkillGap(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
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

        self.officer_user = User(
            id=uuid.uuid4(),
            email=f"officer_sg_{uuid.uuid4().hex[:8]}@placera.edu",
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

    def tearDown(self):
        self.db.rollback()
        self.db.query(Resume).delete()
        self.db.query(JobDrive).delete()
        self.db.query(StudentProfile).delete()
        self.db.query(PlacementOfficerProfile).delete()
        self.db.query(User).delete()
        self.db.commit()
        self.db.close()

    def _create_student(self, name: str, email_prefix: str, skills: list, target_role: str = "Software Engineer"):
        user = User(
            id=uuid.uuid4(),
            email=f"{email_prefix}_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="pw",
            role="student",
            is_active=True,
        )
        self.db.add(user)
        self.db.commit()

        profile = StudentProfile(
            user_id=user.id,
            full_name=name,
            college="Placera University",
            department="Computer Science & Engineering",
            graduation_year=2026,
            admission_number=f"2024BTCS{str(uuid.uuid4().int)[:3]}",
            cgpa=Decimal("8.80"),
            target_role=target_role,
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
            detected_cgpa=Decimal("8.80"),
        )
        self.db.add(resume)
        self.db.commit()

        token = create_access_token(data={"sub": str(user.id), "role": "student"})
        return user, profile, resume, token

    def _create_job(self, title: str, skills: list):
        job = JobDrive(
            id=uuid.uuid4(),
            created_by_officer_id=self.officer_user.id,
            title=title,
            company="CloudTech",
            location="Bangalore",
            category="Software Engineering",
            salary_range="12-18 LPA",
            min_cgpa=Decimal("7.50"),
            deadline=date.today() + timedelta(days=30),
            skills_required=skills,
            description="Build scalable microservices and real-time dashboard interfaces.",
            status="ACTIVE",
        )
        self.db.add(job)
        self.db.commit()
        return job

    def test_dynamic_skill_gap_analysis(self):
        """Verify dynamic skill-gap endpoint calculates real gaps, priorities, and impact."""
        user, profile, resume, token = self._create_student(
            name="Aarav Sharma",
            email_prefix="aarav",
            skills=["Python", "FastAPI"],
            target_role="Software Engineer",
        )
        job = self._create_job(
            title="Software Engineer",
            skills=["Python", "FastAPI", "Docker", "System Design"],
        )

        response = self.client.get(
            f"/api/v1/students/skill-gap?target={job.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 200)

        data = response.json()
        self.assertEqual(data["target_role"], "Software Engineer")
        # 2 out of 4 skills match = 50%
        self.assertEqual(data["match_percentage"], 50)
        gap_names = [g["name"] for g in data["gap_skills"]]
        self.assertIn("Docker", gap_names)
        self.assertIn("System Design", gap_names)
        self.assertNotIn("Python", gap_names)

        for g in data["gap_skills"]:
            self.assertIn(g["priority"], ["High", "Medium"])
            self.assertTrue(g["impact"].startswith("+") and g["impact"].endswith("%"))

    def test_skill_gap_invalid_target_returns_404(self):
        """Verify explicitly supplied invalid job ID returns HTTP 404 instead of fallback."""
        user, profile, resume, token = self._create_student(
            name="Bob",
            email_prefix="bob",
            skills=["SQL", "Python"],
            target_role="Data Engineer",
        )

        response = self.client.get(
            f"/api/v1/students/skill-gap?target={uuid.uuid4()}",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 404)

    def test_skill_gap_fallback_when_no_target_supplied(self):
        """Verify omitting target falls back cleanly to target role or default job."""
        job = self._create_job(
            title="Full Stack AI Engineer",
            skills=["React", "FastAPI", "Python", "Docker"],
        )
        user, profile, resume, token = self._create_student(
            name="Charlie",
            email_prefix="charlie",
            skills=["React", "FastAPI"],
            target_role="Full Stack AI Engineer",
        )

        response = self.client.get(
            "/api/v1/students/skill-gap",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("match_percentage", data)
        self.assertIn("gap_skills", data)

    def test_skill_gap_unauthenticated_returns_401(self):
        """Verify unauthenticated request to /skill-gap returns HTTP 401 and creates no demo records."""
        initial_user_count = self.db.query(User).count()
        initial_resume_count = self.db.query(Resume).count()

        response = self.client.get("/api/v1/students/skill-gap")
        self.assertEqual(response.status_code, 401)

        # Confirm no demo records were inserted
        self.assertEqual(self.db.query(User).count(), initial_user_count)
        self.assertEqual(self.db.query(Resume).count(), initial_resume_count)
        demo_user = self.db.query(User).filter(User.email == "aarav.sharma@placera.edu").first()
        self.assertIsNone(demo_user)

    def test_skill_gap_missing_active_resume_returns_404(self):
        """Verify authenticated student without an active resume receives 404 with no demo records created."""
        user = User(
            id=uuid.uuid4(),
            email=f"noresume_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="pw",
            role="student",
            is_active=True,
        )
        self.db.add(user)
        self.db.commit()

        profile = StudentProfile(
            user_id=user.id,
            full_name="No Resume Student",
            college="Placera University",
            department="Computer Science & Engineering",
            graduation_year=2026,
            cgpa=Decimal("8.50"),
            target_role="Software Engineer",
            active_resume_id=None,
        )
        self.db.add(profile)
        self.db.commit()

        job = self._create_job(
            title="Software Engineer",
            skills=["Python", "FastAPI"],
        )

        token = create_access_token(data={"sub": str(user.id), "role": "student"})

        initial_resume_count = self.db.query(Resume).count()

        response = self.client.get(
            f"/api/v1/students/skill-gap?target={job.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 404)
        data = response.json()
        self.assertIn("No active resume found", data.get("detail", ""))

        # Verify no demo resume was auto-created during the request
        self.assertEqual(self.db.query(Resume).count(), initial_resume_count)
        demo_resume = self.db.query(Resume).filter(Resume.file_name == "Aarav_Sharma_Resume_2026.pdf").first()
        self.assertIsNone(demo_resume)

    def test_skill_gap_uses_active_resume_when_multiple_exist(self):
        """Verify skill-gap explicitly evaluates against active_resume_id when multiple resumes exist."""
        user = User(
            id=uuid.uuid4(),
            email=f"multires_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="pw",
            role="student",
            is_active=True,
        )
        self.db.add(user)
        self.db.commit()

        # Resume 1: Active resume with Python and FastAPI
        resume_active = Resume(
            id=uuid.uuid4(),
            student_id=user.id,
            file_name="active_resume.pdf",
            storage_key=f"resumes/{uuid.uuid4()}.pdf",
            file_size_bytes=2048,
            mime_type="application/pdf",
            parse_status="PARSED",
            extracted_skills=["Python", "FastAPI"],
        )
        self.db.add(resume_active)

        # Resume 2: Newer resume but not marked active, has different skills
        resume_newer = Resume(
            id=uuid.uuid4(),
            student_id=user.id,
            file_name="newer_unselected.pdf",
            storage_key=f"resumes/{uuid.uuid4()}.pdf",
            file_size_bytes=2048,
            mime_type="application/pdf",
            parse_status="PARSED",
            extracted_skills=["Ruby", "Rails"],
        )
        self.db.add(resume_newer)
        self.db.commit()

        profile = StudentProfile(
            user_id=user.id,
            full_name="Multi Resume Student",
            college="Placera University",
            department="Computer Science & Engineering",
            graduation_year=2026,
            active_resume_id=resume_active.id,
        )
        self.db.add(profile)
        self.db.commit()

        job = self._create_job(
            title="Python Developer",
            skills=["Python", "FastAPI", "PostgreSQL"],
        )

        token = create_access_token(data={"sub": str(user.id), "role": "student"})

        response = self.client.get(
            f"/api/v1/students/skill-gap?target={job.id}",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        gap_names = [g["name"] for g in data["gap_skills"]]
        self.assertNotIn("Python", gap_names)
        self.assertNotIn("FastAPI", gap_names)
        self.assertIn("PostgreSQL", gap_names)

    def test_get_student_profile_unauthenticated(self):
        """GET /api/v1/students/me without token returns 401 Unauthorized."""
        response = self.client.get("/api/v1/students/me")
        self.assertEqual(response.status_code, 401)

    def test_get_student_profile_placement_officer_forbidden(self):
        """GET /api/v1/students/me with officer token returns 403 Forbidden."""
        token = create_access_token(data={"sub": str(self.officer_user.id), "role": "placement_officer"})
        response = self.client.get(
            "/api/v1/students/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 403)

    def test_get_student_profile_success(self):
        """GET /api/v1/students/me with valid student token returns real persisted profile."""
        user = User(
            id=uuid.uuid4(),
            email=f"profile_student_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="hashed_pw_test",
            role="student",
            is_active=True,
        )
        self.db.add(user)
        self.db.commit()

        profile = StudentProfile(
            user_id=user.id,
            full_name="Persisted Student Real",
            college="Real Institute of Tech",
            department="Computer Science & Engineering",
            graduation_year=2026,
            admission_number="2026BTCS001",
            cgpa=Decimal("9.15"),
            target_role="Cloud Architect",
            readiness_score=85,
        )
        self.db.add(profile)
        self.db.commit()

        token = create_access_token(data={"sub": str(user.id), "role": "student"})
        response = self.client.get(
            "/api/v1/students/me",
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data["id"], str(user.id))
        self.assertEqual(data["name"], "Persisted Student Real")
        self.assertEqual(data["email"], user.email)
        self.assertEqual(data["department"], "Computer Science & Engineering")
        self.assertEqual(data["cgpa"], 9.15)
        self.assertEqual(data["targetRole"], "Cloud Architect")
        self.assertEqual(data["admission_number"], "2026BTCS001")
        self.assertEqual(data["readinessScore"], 85)


if __name__ == "__main__":
    unittest.main()

