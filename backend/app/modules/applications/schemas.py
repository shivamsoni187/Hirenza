"""Pydantic v2 schemas for Application resources."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict


class ApplicationCreate(BaseModel):
    job_id: uuid.UUID
    resume_id: Optional[uuid.UUID] = None


class ApplicationRead(BaseModel):
    id: uuid.UUID
    job_id: uuid.UUID
    student_id: uuid.UUID
    resume_id: uuid.UUID
    status: str
    match_score_snapshot: Optional[Decimal] = None
    officer_notes: Optional[str] = None
    applied_at: datetime
    updated_at: datetime

    # Denormalized context fields for UI rendering
    job_title: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    salary_range: Optional[str] = None
    student_name: Optional[str] = None
    student_email: Optional[str] = None
    student_department: Optional[str] = None
    student_cgpa: Optional[Decimal] = None
    resume_file_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class ApplicationStatusUpdate(BaseModel):
    status: str
    officer_notes: Optional[str] = None
