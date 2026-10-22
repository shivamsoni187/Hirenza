"""Pydantic v2 schemas for Interview Practice, Question Bank, and Attempt resources."""

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class InterviewQuestionRead(BaseModel):
    id: uuid.UUID
    category: str
    difficulty: str
    question: str
    model_answer: str
    tips: List[str] = Field(default_factory=list)
    evaluation_rubric: Optional[Dict[str, Any]] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)


class InterviewQuestionResponse(BaseModel):
    """Frontend-compatible representation with camelCase field aliases."""
    id: str
    category: str
    difficulty: str
    question: str
    modelAnswer: str
    tips: List[str] = Field(default_factory=list)
    rubric: Optional[Any] = None

    model_config = ConfigDict(from_attributes=True)


class InterviewAttemptCreate(BaseModel):
    question_id: uuid.UUID
    submitted_answer: str = Field(..., min_length=1)


class InterviewAttemptRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    question_id: uuid.UUID
    submitted_answer: str
    score: Optional[int] = None
    concepts_covered: List[Any] = Field(default_factory=list)
    concepts_missed: List[Any] = Field(default_factory=list)
    strengths_feedback: Optional[str] = None
    improvements_feedback: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AttemptCreate(BaseModel):
    """Frontend-compatible attempt submission payload."""
    question_id: str
    student_answer: str = Field(..., min_length=1)
    score: Optional[float] = None
    feedback: Optional[str] = None


class AttemptResponse(BaseModel):
    """Frontend-compatible attempt evaluation response."""
    id: str
    question_id: str
    student_id: str
    student_answer: str
    score: float
    feedback: str
    created_at: str

    model_config = ConfigDict(from_attributes=True)
