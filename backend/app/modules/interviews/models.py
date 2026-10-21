import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Float, ForeignKey, JSON, String, Text
from sqlalchemy.orm import relationship
from app.db.session import Base

class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(String(64), primary_key=True)
    category = Column(String(255), nullable=False, index=True)
    difficulty = Column(String(50), nullable=False)
    question = Column(Text, nullable=False)
    model_answer = Column(Text, nullable=False)
    tips = Column(JSON, default=list)
    rubric = Column(JSON, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    attempts = relationship("InterviewAttempt", back_populates="question_obj", cascade="all, delete-orphan")

class InterviewAttempt(Base):
    __tablename__ = "interview_attempts"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    question_id = Column(String(64), ForeignKey("interview_questions.id"), nullable=False)
    student_id = Column(String(64), nullable=False, index=True)
    student_answer = Column(Text, nullable=False)
    score = Column(Float, nullable=False)
    feedback = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    question_obj = relationship("InterviewQuestion", back_populates="attempts")
