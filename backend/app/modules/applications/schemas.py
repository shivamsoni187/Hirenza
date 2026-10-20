"""Pydantic v2 schemas for Application resources."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Optional
from pydantic import BaseModel, ConfigDict


class ApplicationCreate(BaseModel):
    job_id: uuid.UUID
    resume_id: uuid.UUID


class ApplicationRead(BaseModel):
    id: uuid.UUID
    job_id: uuid.UUID
    student_id: uuid.UUID
    resume_id: uuid.UUID
    status: str
    match_score_snapshot: Optional[Decimal] = None
    applied_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ApplicationStatusUpdate(BaseModel):
    status: str
    officer_notes: Optional[str] = None
