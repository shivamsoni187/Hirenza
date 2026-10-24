"""Job drives and recruitment postings SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base

if TYPE_CHECKING:
    from app.modules.applications.models import Application
    from app.modules.matching.models import MatchReport
    from app.modules.users.models import User


class JobDrive(Base):
    """Campus placement drive or job requisition created by placement officers."""

    __tablename__ = "job_drives"
    __table_args__ = (
        CheckConstraint(
            "status IN ('DRAFT', 'ACTIVE', 'REVIEWING', 'CLOSED')",
            name="ck_job_drives_status",
        ),
        CheckConstraint(
            "min_cgpa >= 0.00 AND min_cgpa <= 10.00",
            name="ck_job_drives_min_cgpa",
        ),
        Index("ix_job_drives_status_deadline", "status", "deadline"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
    )
    created_by_officer_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        index=True,
    )
    company: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        index=True,
    )
    company_logo_url: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    company_logo_public_id: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        index=True,
    )
    location: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )
    employment_type: Mapped[str] = mapped_column(
        String(50),
        default="Full-Time",
        nullable=False,
    )
    category: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True,
    )
    salary_range: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )
    min_cgpa: Mapped[Decimal] = mapped_column(
        Numeric(4, 2),
        default=Decimal("0.00"),
        nullable=False,
    )
    deadline: Mapped[date] = mapped_column(
        Date,
        nullable=False,
        index=True,
    )
    skills_required: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    description: Mapped[str] = mapped_column(
        Text,
        nullable=False,
    )
    jd_storage_key: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    status: Mapped[str] = mapped_column(
        String(32),
        default="ACTIVE",
        nullable=False,
        index=True,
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

    creator: Mapped["User"] = relationship(
        "User",
        back_populates="created_drives",
    )
    applications: Mapped[List["Application"]] = relationship(
        "Application",
        back_populates="job_drive",
        cascade="all, delete-orphan",
    )
    match_reports: Mapped[List["MatchReport"]] = relationship(
        "MatchReport",
        back_populates="job_drive",
        cascade="all, delete-orphan",
    )
