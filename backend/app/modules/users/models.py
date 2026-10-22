"""User and Profile SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    Numeric,
    String,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.modules.applications.models import Application
    from app.modules.auth.models import PasswordResetToken
    from app.modules.interviews.models import InterviewAttempt
    from app.modules.jobs.models import JobDrive
    from app.modules.matching.models import MatchReport
    from app.modules.notifications.models import Notification
    from app.modules.resumes.models import Resume
    from app.modules.student_progress.models import StudentSkillGap, StudentTopicProgress


class User(Base):
    """User account entity for authentication and primary identity."""

    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint(
            "role IN ('student', 'placement_officer')",
            name="ck_users_role",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        index=True,
        nullable=False,
    )
    hashed_password: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    role: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
    )
    is_verified: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    google_id: Mapped[Optional[str]] = mapped_column(
        String(128),
        unique=True,
        index=True,
        nullable=True,
    )
    auth_provider: Mapped[str] = mapped_column(
        String(32),
        default="local",
        server_default="local",
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    # One-to-one profile relationships
    student_profile: Mapped[Optional["StudentProfile"]] = relationship(
        "StudentProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    officer_profile: Mapped[Optional["PlacementOfficerProfile"]] = relationship(
        "PlacementOfficerProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )

    # Domain relationships
    resumes: Mapped[List["Resume"]] = relationship(
        "Resume",
        back_populates="student",
        cascade="all, delete-orphan",
    )
    created_drives: Mapped[List["JobDrive"]] = relationship(
        "JobDrive",
        back_populates="creator",
    )
    applications: Mapped[List["Application"]] = relationship(
        "Application",
        back_populates="student",
        cascade="all, delete-orphan",
    )
    match_reports: Mapped[List["MatchReport"]] = relationship(
        "MatchReport",
        back_populates="student",
        cascade="all, delete-orphan",
    )
    skill_gaps: Mapped[List["StudentSkillGap"]] = relationship(
        "StudentSkillGap",
        back_populates="student",
        cascade="all, delete-orphan",
    )
    topic_progress: Mapped[List["StudentTopicProgress"]] = relationship(
        "StudentTopicProgress",
        back_populates="student",
        cascade="all, delete-orphan",
    )
    interview_attempts: Mapped[List["InterviewAttempt"]] = relationship(
        "InterviewAttempt",
        back_populates="student",
        cascade="all, delete-orphan",
    )
    notifications: Mapped[List["Notification"]] = relationship(
        "Notification",
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="desc(Notification.created_at)",
    )
    reset_tokens: Mapped[List["PasswordResetToken"]] = relationship(
        "PasswordResetToken",
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="desc(PasswordResetToken.created_at)",
    )


class StudentProfile(Base):
    """Profile extension for student accounts."""

    __tablename__ = "student_profiles"
    __table_args__ = (
        CheckConstraint(
            "cgpa >= 0.00 AND cgpa <= 10.00",
            name="ck_student_profiles_cgpa",
        ),
        CheckConstraint(
            "readiness_score >= 0 AND readiness_score <= 100",
            name="ck_student_profiles_readiness_score",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )
    avatar_url: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    college: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        index=True,
    )
    department: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        index=True,
    )
    graduation_year: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        index=True,
    )
    admission_number: Mapped[Optional[str]] = mapped_column(
        String(32),
        unique=True,
        nullable=True,
        index=True,
    )
    cgpa: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(4, 2),
        nullable=True,
    )
    target_role: Mapped[Optional[str]] = mapped_column(
        String(150),
        nullable=True,
    )
    readiness_score: Mapped[int] = mapped_column(
        Integer,
        default=0,
        nullable=False,
    )
    active_resume_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey(
            "resumes.id",
            ondelete="SET NULL",
            use_alter=True,
            name="fk_student_profiles_active_resume_id",
        ),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="student_profile",
    )
    active_resume: Mapped[Optional["Resume"]] = relationship(
        "Resume",
        foreign_keys=[active_resume_id],
        post_update=True,
    )


class PlacementOfficerProfile(Base):
    """Profile extension for campus placement cell officers."""

    __tablename__ = "placement_officer_profiles"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
        index=True,
    )
    full_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
    )
    avatar_url: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    college: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )
    department: Mapped[str] = mapped_column(
        String(150),
        default="Corporate Relations & Placement Cell",
        nullable=False,
    )
    title: Mapped[str] = mapped_column(
        String(150),
        default="Placement Officer",
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    user: Mapped["User"] = relationship(
        "User",
        back_populates="officer_profile",
    )
