"""Interview preparation, question management, and transparent rubric evaluation service."""

import re
import uuid
from typing import Any, Dict, List, Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.seed_questions import seed_interview_questions
from app.modules.interviews.models import InterviewAttempt, InterviewQuestion
from app.modules.users.models import User


def evaluate_answer_rubric(
    question: InterviewQuestion,
    answer_text: str,
) -> Tuple[int, List[str], List[str], str, str]:
    """Heuristic, rule-based rubric evaluation comparing submitted text against question concepts.

    Transparently labels evaluation as heuristic rule-based rather than LLM.
    Returns:
        (score: int, concepts_covered: list, concepts_missed: list, strengths: str, improvements: str)
    """
    clean_text = answer_text.strip()
    words = clean_text.split()
    word_count = len(words)

    rubric = question.evaluation_rubric or {}
    key_concepts_raw = rubric.get("keyConcepts", [])

    concepts_covered: List[str] = []
    concepts_missed: List[str] = []

    # Rubric key concepts can be dicts [{"name": "...", "weight": 25}] or strings
    total_weights = 0
    covered_weights = 0

    for item in key_concepts_raw:
        if isinstance(item, dict):
            c_name = item.get("name", "")
            weight = item.get("weight", 25)
        else:
            c_name = str(item)
            weight = 25

        total_weights += weight
        # Match case-insensitively using main keywords before parentheses or slashes
        clean_keyword = re.sub(r"[\(\)/]", " ", c_name).split()
        # Find if any significant keyword appears
        pattern = "|".join(re.escape(w) for w in clean_keyword if len(w) > 3)
        if pattern and re.search(pattern, clean_text, re.IGNORECASE):
            concepts_covered.append(c_name)
            covered_weights += weight
        else:
            concepts_missed.append(c_name)

    if total_weights > 0:
        concept_score = (covered_weights / total_weights) * 60.0
    else:
        concept_score = 40.0

    # Length and structure bonus (max 25 points)
    if word_count >= 80:
        length_points = 25
    elif word_count >= 40:
        length_points = 18
    elif word_count >= 20:
        length_points = 10
    else:
        length_points = 5

    # Baseline attempt credit (15 points)
    base_points = 15

    total_score = int(round(min(98.0, max(25.0, base_points + concept_score + length_points))))

    strengths_hint = rubric.get("strengthsHint", "Addressed key aspects of the prompt.")
    if concepts_covered:
        strengths = f"Heuristic Evaluation ({total_score}/100): {strengths_hint} Successfully covered: {', '.join(concepts_covered)}."
    else:
        strengths = f"Heuristic Evaluation ({total_score}/100): Initial attempt recorded. Structured practice was initiated."

    missing_suggestions = rubric.get("missingSuggestions", [])
    if concepts_missed:
        advice = missing_suggestions[0] if missing_suggestions else "Deepen your technical explanation."
        improvements = f"Areas to strengthen: Elaborate on {', '.join(concepts_missed)}. Practical tip: {advice}"
    else:
        improvements = "Comprehensive coverage of core rubric concepts. Focus on concise delivery in live interview settings."

    return total_score, concepts_covered, concepts_missed, strengths, improvements


class InterviewService:
    """Service layer for curated interview questions and student practice attempts."""

    @staticmethod
    def get_questions(
        db: Session,
        category: Optional[str] = None,
    ) -> List[InterviewQuestion]:
        """Fetch questions from question bank with optional category filter.

        Seeds initial curated questions idempotently if the repository is empty.
        """
        # Ensure questions are present
        existing_count = db.execute(select(InterviewQuestion.id)).scalars().first()
        if not existing_count:
            seed_interview_questions(db)

        query = select(InterviewQuestion)
        if category and category.strip().lower() != "all":
            cat_clean = category.strip()
            query = query.where(InterviewQuestion.category.ilike(f"%{cat_clean}%"))

        query = query.order_by(InterviewQuestion.created_at.asc())
        return list(db.execute(query).scalars().all())

    @staticmethod
    def get_question_by_id(
        db: Session,
        question_id: uuid.UUID,
    ) -> Optional[InterviewQuestion]:
        """Retrieve question by its primary UUID."""
        return db.execute(
            select(InterviewQuestion).where(InterviewQuestion.id == question_id)
        ).scalar_one_or_none()

    @staticmethod
    def submit_attempt(
        db: Session,
        student_id: uuid.UUID,
        question_id: uuid.UUID,
        submitted_answer: str,
    ) -> InterviewAttempt:
        """Evaluate and persist an interview practice attempt for the student."""
        clean_answer = submitted_answer.strip()
        if not clean_answer:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Submitted answer cannot be empty.",
            )

        question = InterviewService.get_question_by_id(db, question_id)
        if not question:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Interview question not found for id: {question_id}",
            )

        student = db.execute(select(User).where(User.id == student_id)).scalar_one_or_none()
        if not student:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Student account not found for id: {student_id}",
            )

        score, covered, missed, strengths, improvements = evaluate_answer_rubric(
            question=question,
            answer_text=clean_answer,
        )

        attempt = InterviewAttempt(
            id=uuid.uuid4(),
            student_id=student_id,
            question_id=question_id,
            submitted_answer=clean_answer,
            score=score,
            concepts_covered=covered,
            concepts_missed=missed,
            strengths_feedback=strengths,
            improvements_feedback=improvements,
        )

        try:
            db.add(attempt)
            db.commit()
            db.refresh(attempt)
            return attempt
        except Exception:
            db.rollback()
            raise
