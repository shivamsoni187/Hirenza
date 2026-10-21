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
from app.models.matching import JobDrive, Resume, StudentProfile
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

    def tearDown(self):
        self.db.rollback()
        self.db.query(Resume).delete()
        self.db.query(JobDrive).delete()
        self.db.query(StudentProfile).delete()
        self.db.commit()
        self.db.close()

    def test_dynamic_skill_gap_analysis(self):
        """Verify dynamic skill-gap endpoint calculates real gaps, priorities, and impact."""
        student_id = str(uuid.uuid4())
        job_id = str(uuid.uuid4())

        student = StudentProfile(
            id=student_id,
            name="Aarav Sharma",
            email="aarav@placera.edu",
            cgpa=9.0,
            target_role="Software Engineer",
        )
        resume = Resume(
            student_id=student_id,
            filename="resume.pdf",
            is_active=True,
            extracted_skills=["Python", "FastAPI"],
        )
        job = JobDrive(
            id=job_id,
            title="Software Engineer",
            company="CloudTech",
            min_cgpa=8.0,
            skills_required=["Python", "FastAPI", "Docker", "System Design"],
        )
        self.db.add_all([student, resume, job])
        self.db.commit()

        # Request skill-gap analysis
        response = self.client.get(
            f"/api/v1/students/skill-gap?target={job_id}",
            headers={"Authorization": f"Bearer {student_id}"},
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

        # Check priority and impact format
        for g in data["gap_skills"]:
            self.assertIn(g["priority"], ["High", "Medium"])
            self.assertTrue(g["impact"].startswith("+") and g["impact"].endswith("%"))

    def test_skill_gap_invalid_target_returns_404(self):
        """Verify explicitly supplied invalid job ID returns HTTP 404 instead of fallback."""
        student_id = str(uuid.uuid4())
        student = StudentProfile(
            id=student_id,
            name="Bob",
            email="bob@placera.edu",
            cgpa=8.0,
            target_role="Data Engineer",
        )
        resume = Resume(
            student_id=student_id,
            filename="bob.pdf",
            is_active=True,
            extracted_skills=["SQL", "Python"],
        )
        self.db.add_all([student, resume])
        self.db.commit()

        response = self.client.get(
            "/api/v1/students/skill-gap?target=non_existent_job_uuid_9999",
            headers={"Authorization": f"Bearer {student_id}"},
        )
        self.assertEqual(response.status_code, 404)

    def test_skill_gap_fallback_when_no_target_supplied(self):
        """Verify omitting target falls back cleanly to target role or default job."""
        student_id = str(uuid.uuid4())
        student = StudentProfile(
            id=student_id,
            name="Charlie",
            email="charlie@placera.edu",
            cgpa=8.2,
            target_role="Full Stack AI Engineer",
        )
        resume = Resume(
            student_id=student_id,
            filename="charlie.pdf",
            is_active=True,
            extracted_skills=["React", "FastAPI"],
        )
        self.db.add_all([student, resume])
        self.db.commit()

        response = self.client.get(
            "/api/v1/students/skill-gap",
            headers={"Authorization": f"Bearer {student_id}"},
        )
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("match_percentage", data)
        self.assertIn("gap_skills", data)

if __name__ == "__main__":
    unittest.main()
