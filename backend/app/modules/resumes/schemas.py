"""Pydantic v2 schemas for Resume resources."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class ResumeBase(BaseModel):
    file_name: str
    file_size_bytes: int
    mime_type: str = "application/pdf"


class ResumeRead(ResumeBase):
    id: uuid.UUID
    student_id: uuid.UUID
    parse_status: str
    ats_score: Optional[int] = None
    extracted_skills: List[str] = []
    detected_cgpa: Optional[Decimal] = None
    detected_education: Optional[str] = None
    experience_summary: Optional[str] = None
    created_at: datetime
    # Note: private storage_key and raw_text are deliberately withheld from public schema

    model_config = ConfigDict(from_attributes=True)
