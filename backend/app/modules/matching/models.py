"""AI semantic matching and candidate fit report SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.modules.jobs.models import JobDrive
    from app.modules.resumes.models import Resume
    from app.modules.users.models import User


class MatchReport(Base):
    """Semantic match evaluation between a student resume and a job requisition.

    Preserves historical evaluations across resume revisions and algorithm updates.
    The latest active evaluation for a given job and student is identified by `is_latest=True`
    or `ORDER BY evaluation_version DESC, created_at DESC LIMIT 1`.
    """

    __tablename__ = "match_reports"
    __table_args__ = (
        CheckConstraint(
            "overall_match_score >= 0.00 AND overall_match_score <= 100.00",
            name="ck_match_reports_overall_score",
        ),
        CheckConstraint(
            "skills_match >= 0.00 AND skills_match <= 100.00",
            name="ck_match_reports_skills_match",
        ),
        CheckConstraint(
            "experience_fit >= 0.00 AND experience_fit <= 100.00",
            name="ck_match_reports_experience_fit",
        ),
        CheckConstraint(
            "academic_fit >= 0.00 AND academic_fit <= 100.00",
            name="ck_match_reports_academic_fit",
        ),
        CheckConstraint(
            "culture_fit >= 0.00 AND culture_fit <= 100.00",
            name="ck_match_reports_culture_fit",
        ),
        Index("ix_match_reports_lookup", "job_id", "student_id", "created_at"),
        Index("ix_match_reports_latest", "job_id", "student_id", "is_latest"),
        Index(
            "uq_match_reports_latest_job_student",
            "job_id",
            "student_id",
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
    job_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("job_drives.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    student_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("resumes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    overall_match_score: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )
    skills_match: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )
    experience_fit: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )
    academic_fit: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )
    culture_fit: Mapped[Decimal] = mapped_column(
        Numeric(5, 2),
        nullable=False,
    )
    matching_keywords: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    missing_keywords: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    ai_analysis: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    evaluation_version: Mapped[int] = mapped_column(
        Integer,
        default=1,
        nullable=False,
    )
    is_latest: Mapped[bool] = mapped_column(
        Boolean,
        default=True,
        nullable=False,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    job_drive: Mapped["JobDrive"] = relationship(
        "JobDrive",
        back_populates="match_reports",
    )
    student: Mapped["User"] = relationship(
        "User",
        back_populates="match_reports",
    )
    resume: Mapped["Resume"] = relationship(
        "Resume",
        back_populates="match_reports",
    )
