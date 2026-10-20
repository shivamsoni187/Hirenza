"""Pydantic v2 schemas for Matching and Fit Report resources."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class MatchScoreBreakdown(BaseModel):
    skills_match: Decimal
    experience_fit: Decimal
    academic_fit: Decimal
    culture_fit: Decimal


class MatchReportRead(BaseModel):
    id: uuid.UUID
    job_id: uuid.UUID
    student_id: uuid.UUID
    resume_id: uuid.UUID
    overall_match_score: Decimal
    skills_match: Decimal
    experience_fit: Decimal
    academic_fit: Decimal
    culture_fit: Decimal
    matching_keywords: List[str] = []
    missing_keywords: List[str] = []
    ai_analysis: Optional[str] = None
    evaluation_version: int = 1
    is_latest: bool = True
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
