from typing import List, Optional, Any
from pydantic import BaseModel, Field

class InterviewQuestionResponse(BaseModel):
    id: str
    category: str
    difficulty: str
    question: str
    modelAnswer: str
    tips: List[str] = Field(default_factory=list)
    rubric: Optional[Any] = None

    class Config:
        from_attributes = True

class AttemptCreate(BaseModel):
    question_id: str
    student_answer: str = Field(..., min_length=1)
    score: Optional[float] = Field(None, ge=0.0, le=100.0)
    feedback: Optional[str] = None

class AttemptResponse(BaseModel):
    id: str
    question_id: str
    student_id: str
    student_answer: str
    score: float
    feedback: str
    created_at: str

    class Config:
        from_attributes = True
