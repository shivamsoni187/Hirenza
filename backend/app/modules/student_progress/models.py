"""Student progress, skill-gap diagnostics, and roadmap progress SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.modules.jobs.models import JobDrive
    from app.modules.users.models import User


class RoadmapPhase(Base):
    """Shared learning curriculum roadmap phase template."""

    __tablename__ = "roadmap_phases"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    phase_number: Mapped[int] = mapped_column(
        Integer,
        unique=True,
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )
    duration: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
    )
    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    topics: Mapped[List["RoadmapTopic"]] = relationship(
        "RoadmapTopic",
        back_populates="phase",
        cascade="all, delete-orphan",
        order_by="RoadmapTopic.order_index",
    )


class RoadmapTopic(Base):
    """Individual milestones or topics within a roadmap phase."""

    __tablename__ = "roadmap_topics"
    __table_args__ = (
        UniqueConstraint(
            "phase_id",
            "order_index",
            name="uq_roadmap_topics_phase_order",
        ),
        UniqueConstraint(
            "phase_id",
            "title",
            name="uq_roadmap_topics_phase_title",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    phase_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmap_phases.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    order_index: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )

    phase: Mapped["RoadmapPhase"] = relationship(
        "RoadmapPhase",
        back_populates="topics",
    )
    student_progress: Mapped[List["StudentTopicProgress"]] = relationship(
        "StudentTopicProgress",
        back_populates="topic",
        cascade="all, delete-orphan",
    )


class StudentTopicProgress(Base):
    """Student progress tracking on individual roadmap topics."""

    __tablename__ = "student_topic_progress"
    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "topic_id",
            name="uq_student_topic_progress",
        ),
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
    topic_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("roadmap_topics.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    is_completed: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    student: Mapped["User"] = relationship(
        "User",
        back_populates="topic_progress",
    )
    topic: Mapped["RoadmapTopic"] = relationship(
        "RoadmapTopic",
        back_populates="student_progress",
    )


class StudentSkillGap(Base):
    """Persisted skill gap diagnostics for students against target roles or job drives."""

    __tablename__ = "student_skill_gaps"
    __table_args__ = (
        CheckConstraint(
            "overall_match_score >= 0 AND overall_match_score <= 100",
            name="ck_student_skill_gaps_score",
        ),
        Index("ix_skill_gaps_student_latest", "student_id", "is_latest"),
        Index(
            "uq_student_skill_gaps_latest_student_role",
            "student_id",
            "target_role",
            unique=True,
            postgresql_where=text("is_latest = TRUE"),
            sqlite_where=text("is_latest = 1"),
        ),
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
    target_role: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        index=True,
    )
    job_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("job_drives.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    overall_match_score: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )
    summary: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    strong_skills: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    gap_skills: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    recommended_action: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    is_latest: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    student: Mapped["User"] = relationship(
        "User",
        back_populates="skill_gaps",
    )
    job_drive: Mapped[Optional["JobDrive"]] = relationship(
        "JobDrive",
    )
