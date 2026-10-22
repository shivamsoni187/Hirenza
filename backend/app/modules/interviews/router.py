"""Interviews API router providing question banks, attempt submissions, and evaluation."""

import uuid
from typing import Any, Dict, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import get_current_user, require_student
from app.modules.interviews.models import InterviewAttempt, InterviewQuestion
from app.modules.interviews.schemas import (
    AttemptCreate,
    AttemptResponse,
    InterviewAttemptCreate,
    InterviewAttemptRead,
    InterviewQuestionRead,
    InterviewQuestionResponse,
)
from app.modules.interviews.service import InterviewService
from app.modules.users.models import User

router = APIRouter(prefix="/interviews", tags=["Interviews"])


@router.get("/status")
def interviews_status():
    """Endpoint checking interviews module readiness and status."""
    return {"module": "interviews", "status": "active", "engine": "heuristic-rubric"}


@router.get("/questions", response_model=List[InterviewQuestionResponse])
def get_interview_questions(
    category: Optional[str] = Query(None, description="Category filter (Technical, System Design, Behavioral, Frontend)"),
    db: Session = Depends(get_db),
):
    """Retrieve curated interview questions with optional category filter."""
    questions = InterviewService.get_questions(db=db, category=category)
    return [
        InterviewQuestionResponse(
            id=str(q.id),
            category=q.category,
            difficulty=q.difficulty,
            question=q.question,
            modelAnswer=q.model_answer,
            tips=q.tips or [],
            rubric=q.evaluation_rubric,
        )
        for q in questions
    ]


@router.get("/questions/{question_id}", response_model=InterviewQuestionResponse)
def get_interview_question_detail(
    question_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    """Retrieve detailed question information by UUID."""
    question = InterviewService.get_question_by_id(db, question_id)
    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Interview question not found for id: {question_id}",
        )
    return InterviewQuestionResponse(
        id=str(question.id),
        category=question.category,
        difficulty=question.difficulty,
        question=question.question,
        modelAnswer=question.model_answer,
        tips=question.tips or [],
        rubric=question.evaluation_rubric,
    )


@router.post("/attempts", response_model=AttemptResponse, status_code=status.HTTP_201_CREATED)
def submit_interview_attempt(
    payload: AttemptCreate,
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Evaluate and record a student practice answer using the question's rubric."""
    try:
        q_uuid = uuid.UUID(str(payload.question_id))
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid question ID format: {payload.question_id}",
        )

    attempt = InterviewService.submit_attempt(
        db=db,
        student_id=current_user.id,
        question_id=q_uuid,
        submitted_answer=payload.student_answer,
    )

    combined_feedback = f"{attempt.strengths_feedback} {attempt.improvements_feedback}".strip()

    return AttemptResponse(
        id=str(attempt.id),
        question_id=str(attempt.question_id),
        student_id=str(attempt.student_id),
        student_answer=attempt.submitted_answer,
        score=float(attempt.score) if attempt.score is not None else 75.0,
        feedback=combined_feedback,
        created_at=attempt.created_at.isoformat(),
    )


@router.get("/attempts/my", response_model=List[InterviewAttemptRead])
def get_my_interview_attempts(
    current_user: User = Depends(require_student),
    db: Session = Depends(get_db),
):
    """Retrieve all interview practice attempts for the currently authenticated student."""
    attempts = db.execute(
        select(InterviewAttempt)
        .where(InterviewAttempt.student_id == current_user.id)
        .order_by(InterviewAttempt.created_at.desc())
    ).scalars().all()
    return list(attempts)
