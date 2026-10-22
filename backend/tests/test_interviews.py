import os
import sys
import unittest
import uuid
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
from app.db.seed_questions import seed_interview_questions
from app.db.session import Base, get_db
from app.modules.interviews.models import InterviewAttempt, InterviewQuestion
from app.modules.interviews.service import InterviewService, evaluate_answer_rubric
from app.modules.users.models import StudentProfile, User
from main import app


class TestInterviewsModule(unittest.TestCase):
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
        seed_interview_questions(self.db)

        # Create canonical student User and StudentProfile for authenticated tests
        self.student_user = User(
            id=uuid.uuid4(),
            email=f"interview_student_{uuid.uuid4().hex[:8]}@placera.edu",
            hashed_password="hashed_pw_test",
            role="student",
            is_active=True,
        )
        self.db.add(self.student_user)
        self.db.commit()
        self.db.refresh(self.student_user)

        self.student_profile = StudentProfile(
            user_id=self.student_user.id,
            full_name="Aarav Sharma",
            college="Placera University",
            department="Computer Science & Engineering",
            graduation_year=2026,
            admission_number="2024BTCS073",
            cgpa=Decimal("8.80"),
            target_role="Full Stack AI Engineer",
            readiness_score=85,
        )
        self.db.add(self.student_profile)
        self.db.commit()

        self.auth_token = create_access_token(data={"sub": str(self.student_user.id), "role": "student"})
        self.auth_headers = {"Authorization": f"Bearer {self.auth_token}"}

    def tearDown(self):
        self.db.rollback()
        self.db.query(InterviewAttempt).delete()
        self.db.query(InterviewQuestion).delete()
        self.db.query(StudentProfile).delete()
        self.db.query(User).delete()
        self.db.commit()
        self.db.close()

    def test_get_questions_returns_database_questions(self):
        """Verify GET /interviews/questions returns real database questions with expected frontend schema."""
        response = self.client.get("/api/v1/interviews/questions")
        self.assertEqual(response.status_code, 200)

        questions = response.json()
        self.assertGreaterEqual(len(questions), 4)

        # Verify properties expected by InterviewPrep.jsx
        first = questions[0]
        self.assertIn("id", first)
        self.assertIn("category", first)
        self.assertIn("difficulty", first)
        self.assertIn("question", first)
        self.assertIn("modelAnswer", first)
        self.assertIn("tips", first)
        self.assertIsInstance(first["tips"], list)

    def test_category_filtering(self):
        """Verify category filtering works and returns matching questions or empty list."""
        resp_tech = self.client.get("/api/v1/interviews/questions?category=Technical")
        self.assertEqual(resp_tech.status_code, 200)
        tech_questions = resp_tech.json()
        self.assertTrue(all("technical" in q["category"].lower() for q in tech_questions))

        resp_sys = self.client.get("/api/v1/interviews/questions?category=System%20Design")
        self.assertEqual(resp_sys.status_code, 200)
        sys_questions = resp_sys.json()
        self.assertTrue(all("system design" in q["category"].lower() for q in sys_questions))

        resp_empty = self.client.get("/api/v1/interviews/questions?category=NonExistent12345")
        self.assertEqual(resp_empty.status_code, 200)
        self.assertEqual(resp_empty.json(), [])

        resp_all = self.client.get("/api/v1/interviews/questions?category=All")
        self.assertEqual(resp_all.status_code, 200)
        self.assertGreaterEqual(len(resp_all.json()), 4)

    def test_post_attempt_persists_attempt_for_authenticated_student(self):
        """Verify POST /interviews/attempts evaluates, persists, and links attempt to authenticated student."""
        question = self.db.execute(select(InterviewQuestion)).scalars().first()
        self.assertIsNotNone(question)

        payload = {
            "question_id": str(question.id),
            "student_answer": (
                "FastAPI is built on Starlette and uses an ASGI event loop. "
                "Async def handles non-blocking I/O while BackgroundTasks handles lightweight queue jobs."
            ),
        }

        response = self.client.post("/api/v1/interviews/attempts", json=payload, headers=self.auth_headers)
        self.assertEqual(response.status_code, 201)

        data = response.json()
        self.assertEqual(data["question_id"], str(question.id))
        self.assertEqual(data["student_id"], str(self.student_user.id))
        self.assertGreaterEqual(data["score"], 50.0)
        self.assertLessEqual(data["score"], 100.0)
        self.assertTrue(len(data["feedback"]) > 0)

        # Verify persisted in database
        persisted = self.db.execute(
            select(InterviewAttempt).where(InterviewAttempt.id == uuid.UUID(data["id"]))
        ).scalar_one_or_none()
        self.assertIsNotNone(persisted)
        self.assertEqual(persisted.student_id, self.student_user.id)
        self.assertEqual(persisted.question_id, question.id)

    def test_post_attempt_requires_authentication(self):
        """Verify unauthenticated request to POST /interviews/attempts returns 401."""
        question = self.db.execute(select(InterviewQuestion)).scalars().first()
        payload = {
            "question_id": str(question.id),
            "student_answer": "An answer without auth header",
        }
        response = self.client.post("/api/v1/interviews/attempts", json=payload)
        self.assertEqual(response.status_code, 401)

    def test_post_attempt_invalid_question_id(self):
        """Verify attempt on non-existent question returns 404."""
        random_uuid = str(uuid.uuid4())
        payload = {
            "question_id": random_uuid,
            "student_answer": "Valid answer text for non-existent question",
        }
        response = self.client.post("/api/v1/interviews/attempts", json=payload, headers=self.auth_headers)
        self.assertEqual(response.status_code, 404)

    def test_post_attempt_empty_answer_validation(self):
        """Verify empty answer triggers 422 Unprocessable Entity."""
        question = self.db.execute(select(InterviewQuestion)).scalars().first()
        payload = {
            "question_id": str(question.id),
            "student_answer": "   ",
        }
        response = self.client.post("/api/v1/interviews/attempts", json=payload, headers=self.auth_headers)
        self.assertEqual(response.status_code, 422)

    def test_interview_service_evaluation(self):
        """Verify evaluate_answer_rubric evaluates answers and produces rubric score and feedback."""
        question = self.db.execute(select(InterviewQuestion)).scalars().first()
        self.assertIsNotNone(question)

        score, covered, missed, strengths, improvements = evaluate_answer_rubric(
            question=question,
            answer_text="FastAPI uses Starlette ASGI event loop with async await for non-blocking IO."
        )
        self.assertGreaterEqual(score, 40)
        self.assertLessEqual(score, 100)
        self.assertIn("Heuristic Evaluation", strengths)


if __name__ == "__main__":
    unittest.main()
