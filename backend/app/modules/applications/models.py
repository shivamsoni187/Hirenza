"""Job application SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.modules.jobs.models import JobDrive
    from app.modules.resumes.models import Resume
    from app.modules.users.models import User


class Application(Base):
    """Student application submission to a specific campus placement drive."""

    __tablename__ = "applications"
    __table_args__ = (
        CheckConstraint(
            "status IN ('APPLIED', 'UNDER_REVIEW', 'SHORTLISTED', 'INTERVIEW_SCHEDULED', 'SELECTED', 'REJECTED')",
            name="ck_applications_status",
        ),
        UniqueConstraint("job_id", "student_id", name="uq_applications_job_student"),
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
        ForeignKey("resumes.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(50),
        default="APPLIED",
        nullable=False,
        index=True,
    )
    match_score_snapshot: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(5, 2),
        nullable=True,
    )
    officer_notes: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    applied_at: Mapped[datetime] = mapped_column(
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

    job_drive: Mapped["JobDrive"] = relationship(
        "JobDrive",
        back_populates="applications",
    )
    student: Mapped["User"] = relationship(
        "User",
        back_populates="applications",
    )
    resume: Mapped["Resume"] = relationship(
        "Resume",
        back_populates="applications",
    )
