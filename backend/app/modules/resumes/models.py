"""Resume domain SQLAlchemy 2.0 ORM models."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, List, Optional

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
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


class Resume(Base):
    """Uploaded student resume metadata, storage keys, and parsed ATS attributes."""

    __tablename__ = "resumes"
    __table_args__ = (
        CheckConstraint(
            "parse_status IN ('PENDING', 'PROCESSING', 'PARSED', 'FAILED')",
            name="ck_resumes_parse_status",
        ),
        CheckConstraint(
            "ats_score >= 0 AND ats_score <= 100",
            name="ck_resumes_ats_score",
        ),
        Index("ix_resumes_student_status", "student_id", "parse_status"),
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
    file_name: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )
    storage_key: Mapped[str] = mapped_column(
        String(512),
        unique=True,
        nullable=False,
        index=True,
    )
    cloudinary_public_id: Mapped[Optional[str]] = mapped_column(
        String(255),
        nullable=True,
        index=True,
    )
    cloudinary_url: Mapped[Optional[str]] = mapped_column(
        String(512),
        nullable=True,
    )
    file_size_bytes: Mapped[int] = mapped_column(
        BigInteger,
        nullable=False,
    )
    mime_type: Mapped[str] = mapped_column(
        String(64),
        default="application/pdf",
        nullable=False,
    )
    sha256_checksum: Mapped[Optional[str]] = mapped_column(
        String(64),
        nullable=True,
        index=True,
    )
    parse_status: Mapped[str] = mapped_column(
        String(32),
        default="PENDING",
        nullable=False,
        index=True,
    )
    ats_score: Mapped[Optional[int]] = mapped_column(
        Integer,
        nullable=True,
    )
    extracted_skills: Mapped[list] = mapped_column(
        JSONB,
        default=list,
        server_default="[]",
        nullable=False,
    )
    detected_cgpa: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(4, 2),
        nullable=True,
    )
    detected_education: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    experience_summary: Mapped[Optional[str]] = mapped_column(
        Text,
        nullable=True,
    )
    raw_text: Mapped[Optional[str]] = mapped_column(
        Text,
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

    student: Mapped["User"] = relationship(
        "User",
        back_populates="resumes",
    )
    applications: Mapped[List["Application"]] = relationship(
        "Application",
        back_populates="resume",
    )
    match_reports: Mapped[List["MatchReport"]] = relationship(
        "MatchReport",
        back_populates="resume",
    )
