"""Pydantic v2 schemas for User and Profile resources."""

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator


UserRole = Literal["student", "placement_officer"]


class UserBase(BaseModel):
    email: EmailStr
    role: UserRole
    is_active: bool = True

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role(cls, value: str) -> str:
        """Normalizes frontend 'placement' alias to canonical 'placement_officer'."""
        if value == "placement":
            return "placement_officer"
        return value


class UserCreate(UserBase):
    password: str


class UserRead(BaseModel):
    id: uuid.UUID
    email: EmailStr
    role: str
    is_active: bool
    is_verified: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StudentProfileBase(BaseModel):
    full_name: str
    avatar_url: Optional[str] = None
    college: str
    department: str
    graduation_year: int
    cgpa: Optional[Decimal] = None
    target_role: Optional[str] = None
    readiness_score: int = 0


class StudentProfileRead(StudentProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    active_resume_id: Optional[uuid.UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class PlacementOfficerProfileBase(BaseModel):
    full_name: str
    avatar_url: Optional[str] = None
    college: str
    department: str = "Corporate Relations & Placement Cell"
    title: str = "Placement Officer"


class PlacementOfficerProfileRead(PlacementOfficerProfileBase):
    id: uuid.UUID
    user_id: uuid.UUID
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
