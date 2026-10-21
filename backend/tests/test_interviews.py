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
from app.db.seed_questions import seed_questions
from app.db.session import Base, get_db
from app.models.matching import StudentProfile
from app.modules.interviews.models import InterviewAttempt, InterviewQuestion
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
        seed_questions(self.db)
        # Create student for auth tests
        self.test_student = StudentProfile(
            id="usr_test_student_123",
            name="Test Student",
            email="test.student@placera.edu",
            cgpa=8.8,
            target_role="Full Stack AI Engineer",
        )
        self.db.add(self.test_student)
        self.db.commit()

    def tearDown(self):
        self.db.rollback()
        self.db.query(InterviewAttempt).delete()
        self.db.query(InterviewQuestion).delete()
        self.db.query(StudentProfile).delete()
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
        # Filter for Technical
        resp_tech = self.client.get("/api/v1/interviews/questions?category=Technical")
        self.assertEqual(resp_tech.status_code, 200)
        tech_questions = resp_tech.json()
        self.assertTrue(all("technical" in q["category"].lower() for q in tech_questions))

        # Filter for System Design
        resp_sys = self.client.get("/api/v1/interviews/questions?category=System%20Design")
        self.assertEqual(resp_sys.status_code, 200)
        sys_questions = resp_sys.json()
        self.assertTrue(all("system design" in q["category"].lower() for q in sys_questions))

        # Filter for non-existent category
        resp_empty = self.client.get("/api/v1/interviews/questions?category=NonExistent12345")
        self.assertEqual(resp_empty.status_code, 200)
        self.assertEqual(resp_empty.json(), [])

        # Filter with 'All'
        resp_all = self.client.get("/api/v1/interviews/questions?category=All")
        self.assertEqual(resp_all.status_code, 200)
        self.assertGreaterEqual(len(resp_all.json()), 4)

    def test_post_attempt_persists_attempt_for_authenticated_student(self):
        """Verify POST /interviews/attempts evaluates, persists, and links attempt to authenticated student."""
        headers = {"Authorization": "Bearer usr_test_student_123"}
        payload = {
            "question_id": "q_1",
            "student_answer": "FastAPI is built on Starlette and uses an ASGI event loop. Async def handles non-blocking I/O while BackgroundTasks handles lightweight queue jobs.",
        }

        response = self.client.post("/api/v1/interviews/attempts", json=payload, headers=headers)
        self.assertEqual(response.status_code, 201)

        data = response.json()
        self.assertEqual(data["question_id"], "q_1")
        self.assertEqual(data["student_id"], "usr_test_student_123")
        self.assertGreaterEqual(data["score"], 50.0)
        self.assertLessEqual(data["score"], 100.0)
        self.assertTrue(len(data["feedback"]) > 0)

        # Verify persisted in database
        persisted = self.db.query(InterviewAttempt).filter(InterviewAttempt.id == data["id"]).first()
        self.assertIsNotNone(persisted)
        self.assertEqual(persisted.student_id, "usr_test_student_123")
        self.assertEqual(persisted.question_id, "q_1")

    def test_post_attempt_requires_authentication(self):
        """Verify unauthenticated request to POST /interviews/attempts returns 401."""
        payload = {
            "question_id": "q_1",
            "student_answer": "An answer without auth header",
        }
        response = self.client.post("/api/v1/interviews/attempts", json=payload)
        self.assertEqual(response.status_code, 401)

    def test_post_attempt_invalid_question_id(self):
        """Verify attempt on non-existent question returns 404."""
        headers = {"Authorization": "Bearer usr_test_student_123"}
        payload = {
            "question_id": "non_existent_question_999",
            "student_answer": "Valid answer text",
        }
        response = self.client.post("/api/v1/interviews/attempts", json=payload, headers=headers)
        self.assertEqual(response.status_code, 404)

    def test_post_attempt_empty_answer_validation(self):
        """Verify empty answer triggers 422 Unprocessable Entity."""
        headers = {"Authorization": "Bearer usr_test_student_123"}
        payload = {
            "question_id": "q_1",
            "student_answer": "   ",
        }
        response = self.client.post("/api/v1/interviews/attempts", json=payload, headers=headers)
        self.assertEqual(response.status_code, 422)

    def test_interview_service_evaluation(self):
        """Verify InterviewService class evaluates answers and produces rubric score and feedback."""
        from app.modules.interviews.service import InterviewService
        question = self.db.query(InterviewQuestion).filter(InterviewQuestion.id == "q_1").first()
        self.assertIsNotNone(question)

        score, feedback = InterviewService.evaluate_answer_rubric(
            question=question,
            answer_text="FastAPI uses Starlette ASGI event loop with async await for non-blocking IO."
        )
        self.assertGreaterEqual(score, 50.0)
        self.assertLessEqual(score, 100.0)
        self.assertIn("Evaluated score", feedback)

if __name__ == "__main__":
    unittest.main()

