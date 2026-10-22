"""Authentication schemas with Pydantic v2 validation."""

import uuid
from decimal import Decimal
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


UserRole = Literal["student", "placement_officer"]


class UserPublic(BaseModel):
    """Sanitized public user and profile representation safe for client consumption."""

    id: uuid.UUID
    email: EmailStr
    role: str
    name: str
    avatar: Optional[str] = None
    is_active: bool = True
    is_verified: bool = False

    # Student-specific fields
    admissionNumber: Optional[str] = None
    college: Optional[str] = None
    department: Optional[str] = None
    graduationYear: Optional[int] = None
    cgpa: Optional[Decimal] = None
    targetRole: Optional[str] = None
    readinessScore: Optional[int] = None
    resumeUploaded: Optional[bool] = False
    resumeFileName: Optional[str] = None

    # Placement Officer-specific fields
    title: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    """OAuth2-compatible bearer token with serialized public user profile."""

    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class TokenPayload(BaseModel):
    """Decoded JWT claims payload."""

    sub: str
    role: str
    email: Optional[EmailStr] = None
    exp: Optional[int] = None
    iat: Optional[int] = None


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1)
    role: Optional[str] = None


class RegisterRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    role: UserRole = "student"
    admission_number: Optional[str] = None
    college: Optional[str] = "Engineering College"
    department: Optional[str] = "Computer Science"
    graduationYear: Optional[int] = 2026

    @field_validator("role", mode="before")
    @classmethod
    def normalize_role(cls, value: str) -> str:
        """Normalizes frontend 'placement' alias to canonical 'placement_officer'."""
        if isinstance(value, str):
            v = value.strip().lower()
            if v in ("placement", "placement_officer", "officer"):
                return "placement_officer"
        return value

    @field_validator("admission_number", mode="before")
    @classmethod
    def normalize_admission_number(cls, value: Optional[str]) -> Optional[str]:
        """Trims and converts admission number to uppercase."""
        if isinstance(value, str):
            cleaned = value.strip().upper()
            return cleaned if cleaned else None
        return value


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class VerifyResetTokenRequest(BaseModel):
    token: str = Field(..., min_length=10)


class ResetPasswordRequest(BaseModel):
    token: str = Field(..., min_length=10)
    new_password: str = Field(..., min_length=6, max_length=128)


class GoogleAuthRequest(BaseModel):
    id_token: str = Field(..., min_length=10)
    admission_number: Optional[str] = None

    @field_validator("admission_number", mode="before")
    @classmethod
    def normalize_admission_number(cls, value: Optional[str]) -> Optional[str]:
        """Trims and converts admission number to uppercase."""
        if isinstance(value, str):
            cleaned = value.strip().upper()
            return cleaned if cleaned else None
        return value


class MessageResponse(BaseModel):
    message: str
    detail: Optional[str] = None
