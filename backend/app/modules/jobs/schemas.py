"""Pydantic v2 schemas for Job Drive resources."""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


class JobDriveBase(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    company: str = Field(..., min_length=2, max_length=200)
    company_logo_url: Optional[str] = None
    company_logo_public_id: Optional[str] = None
    location: str = Field(..., min_length=2, max_length=200)
    employment_type: str = "Full-Time"
    category: str = "Software Development"
    salary_range: str = Field(..., min_length=2, max_length=100)
    min_cgpa: Decimal = Field(default=Decimal("0.00"), ge=Decimal("0.00"), le=Decimal("10.00"))
    deadline: date
    skills_required: List[str] = []
    description: str = Field(..., min_length=5)


class JobDriveCreate(JobDriveBase):
    pass


class JobDriveRead(JobDriveBase):
    id: uuid.UUID
    created_by_officer_id: uuid.UUID
    status: str
    applicants_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class JobDriveUpdate(BaseModel):
    title: Optional[str] = None
    company: Optional[str] = None
    company_logo_url: Optional[str] = None
    company_logo_public_id: Optional[str] = None
    location: Optional[str] = None
    employment_type: Optional[str] = None
    category: Optional[str] = None
    salary_range: Optional[str] = None
    min_cgpa: Optional[Decimal] = None
    deadline: Optional[date] = None
    skills_required: Optional[List[str]] = None
    description: Optional[str] = None
    status: Optional[str] = None


class JobStatusUpdate(BaseModel):
    status: Literal["ACTIVE", "REVIEWING", "CLOSED", "DRAFT"]


class JDExtractResponse(BaseModel):
    suggested_title: Optional[str] = None
    suggested_company: Optional[str] = None
    suggested_skills: List[str] = []
    extracted_summary: Optional[str] = None


class CompanyLogoUploadResponse(BaseModel):
    url: str
    public_id: str
    bytes: int
    format: str

