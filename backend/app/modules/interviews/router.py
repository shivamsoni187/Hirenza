import uuid
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.api.deps import get_current_student
from app.db.seed_questions import seed_questions
from app.db.session import get_db
from app.models.matching import StudentProfile
from app.modules.interviews.models import InterviewAttempt, InterviewQuestion
from app.modules.interviews.schemas import AttemptCreate, AttemptResponse, InterviewQuestionResponse
from app.modules.interviews.service import evaluate_answer_rubric

router = APIRouter()

@router.get("/questions", response_model=List[InterviewQuestionResponse])
def get_interview_questions(
    category: Optional[str] = Query(None, description="Category filter for interview questions"),
    db: Session = Depends(get_db),
):
    """Retrieve interview questions from the database with optional category filtering."""
    # Ensure initial questions are seeded if the table is empty
    count = db.query(InterviewQuestion).count()
    if count == 0:
        seed_questions(db)

    query = db.query(InterviewQuestion)
    if category and category.strip().lower() != "all":
        cat_clean = category.strip()
        query = query.filter(InterviewQuestion.category.ilike(f"%{cat_clean}%"))

    questions = query.all()
    return [
        InterviewQuestionResponse(
            id=q.id,
            category=q.category,
            difficulty=q.difficulty,
            question=q.question,
            modelAnswer=q.model_answer,
            tips=q.tips or [],
            rubric=q.rubric,
        )
        for q in questions
    ]

@router.post("/attempts", response_model=AttemptResponse, status_code=status.HTTP_201_CREATED)
def record_interview_attempt(
    payload: AttemptCreate,
    student: StudentProfile = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Record an evaluated interview practice attempt for the authenticated student."""
    # Validate question existence
    question = db.query(InterviewQuestion).filter(InterviewQuestion.id == payload.question_id).first()
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interview question not found for id: {payload.question_id}",
        )

    clean_answer = payload.student_answer.strip()
    if not clean_answer:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Student answer cannot be empty.",
        )

    # Use evaluator if score/feedback not fully supplied or validate provided score
    if payload.score is None or not payload.feedback:
        eval_score, eval_feedback = evaluate_answer_rubric(question, clean_answer)
        score = payload.score if payload.score is not None else eval_score
        feedback = payload.feedback if payload.feedback else eval_feedback
    else:
        score = max(0.0, min(100.0, payload.score))
        feedback = payload.feedback

    attempt = InterviewAttempt(
        id=str(uuid.uuid4()),
        question_id=question.id,
        student_id=student.id,
        student_answer=clean_answer,
        score=round(score, 1),
        feedback=feedback,
    )
    try:
        db.add(attempt)
        db.commit()
        db.refresh(attempt)
    except Exception:
        db.rollback()
        raise

    return AttemptResponse(
        id=attempt.id,
        question_id=attempt.question_id,
        student_id=attempt.student_id,
        student_answer=attempt.student_answer,
        score=attempt.score,
        feedback=attempt.feedback,
        created_at=attempt.created_at.isoformat(),
    )
