"""Pydantic v2 schemas for Job Drive resources."""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class JobDriveBase(BaseModel):
    title: str
    company: str
    company_logo_url: Optional[str] = None
    location: str
    employment_type: str = "Full-Time"
    category: str
    salary_range: str
    min_cgpa: Decimal = Decimal("0.00")
    deadline: date
    skills_required: List[str] = []
    description: str


class JobDriveCreate(JobDriveBase):
    pass


class JobDriveRead(JobDriveBase):
    id: uuid.UUID
    created_by_officer_id: uuid.UUID
    status: str
    created_at: datetime
    updated_at: datetime
    # Note: jd_storage_key is withheld from public response

    model_config = ConfigDict(from_attributes=True)


class JobDriveUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    company_logo_url: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    category: Optional[str] = None
    salary_range: Optional[str] = None
    min_cgpa: Optional[Decimal] = None
    deadline: Optional[date] = None
    skills_required: Optional[List[str]] = None
    description: Optional[str] = None
    status: Optional[str] = None
