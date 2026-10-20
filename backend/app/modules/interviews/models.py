"""Interview practice and evaluation SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.modules.users.models import User


class InterviewQuestion(Base):
    """Curated placement mock interview question bank with evaluation rubrics."""

    __tablename__ = "interview_questions"
    __table_args__ = (
        CheckConstraint(
            "difficulty IN ('Easy', 'Medium', 'Hard')",
            name="ck_interview_questions_difficulty",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
    )
    difficulty: Mapped[str] = mapped_column(
        String(20),
        default="Medium",
        nullable=False,
        index=True,
    )
    question: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    model_answer: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    tips: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    evaluation_rubric: Mapped[Optional[dict]] = mapped_column(
        JSONB,
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    attempts: Mapped[List["InterviewAttempt"]] = relationship(
        "InterviewAttempt",
        back_populates="question",
        cascade="all, delete-orphan",
    )


class InterviewAttempt(Base):
    """Student mock interview submission, automated scoring, and feedback record."""

    __tablename__ = "interview_attempts"
    __table_args__ = (
        CheckConstraint(
            "score >= 0 AND score <= 100",
            name="ck_interview_attempts_score",
        ),
        Index("ix_interview_attempts_student_created", "student_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("interview_questions.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    submitted_answer: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    score: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )
    concepts_covered: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    concepts_missed: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    strengths_feedback: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    improvements_feedback: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    student: Mapped["User"] = relationship(
        "User",
        back_populates="interview_attempts",
    )
    question: Mapped["InterviewQuestion"] = relationship(
        "InterviewQuestion",
        back_populates="attempts",
    )
