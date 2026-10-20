"""Pydantic v2 schemas for Interview Practice and Attempt resources."""

import uuid
from datetime import datetime
from typing import Any, List, Optional
from pydantic import BaseModel, ConfigDict


class InterviewQuestionRead(BaseModel):
    id: uuid.UUID
    category: str
    difficulty: str
    question: str
    model_answer: str
    tips: List[str] = []
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class InterviewAttemptCreate(BaseModel):
    question_id: uuid.UUID
    submitted_answer: str


class InterviewAttemptRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    question_id: uuid.UUID
    submitted_answer: str
    score: Optional[int] = None
    concepts_covered: List[Any] = []
    concepts_missed: List[Any] = []
    strengths_feedback: Optional[str] = None
    improvements_feedback: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
