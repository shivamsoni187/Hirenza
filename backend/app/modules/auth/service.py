"""Authentication and user provisioning business logic service."""

import uuid
from typing import Optional, Tuple
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.security import create_access_token, get_password_hash, verify_password
from app.modules.auth.schemas import LoginRequest, RegisterRequest, UserPublic
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User


def build_user_public(user: User) -> UserPublic:
    """Builds a safe, sanitized public user schema from a User ORM instance and its profile."""
    name = "User"
    avatar = None
    college = None
    department = None
    graduation_year = None
    cgpa = None
    target_role = None
    readiness_score = None
    resume_uploaded = False
    resume_file_name = None
    title = None

    if user.role == "student" and user.student_profile:
        sp = user.student_profile
        name = sp.full_name
        avatar = sp.avatar_url
        college = sp.college
        department = sp.department
        graduation_year = sp.graduation_year
        cgpa = sp.cgpa
        target_role = sp.target_role
        readiness_score = sp.readiness_score
        if sp.active_resume:
            resume_uploaded = True
            resume_file_name = sp.active_resume.file_name
        elif sp.active_resume_id:
            resume_uploaded = True
    elif user.role == "placement_officer" and user.officer_profile:
        op = user.officer_profile
        name = op.full_name
        avatar = op.avatar_url
        college = op.college
        department = op.department
        title = op.title

    return UserPublic(
        id=user.id,
        email=user.email,
        role=user.role,
        name=name,
        avatar=avatar,
        is_active=user.is_active,
        is_verified=user.is_verified,
        college=college,
        department=department,
        graduationYear=graduation_year,
        cgpa=cgpa,
        targetRole=target_role,
        readinessScore=readiness_score,
        resumeUploaded=resume_uploaded,
        resumeFileName=resume_file_name,
        title=title,
    )


class AuthService:
    """Service layer handling registration, credential verification, and user lookup."""

    @staticmethod
    def get_user_by_email(db: Session, email: str) -> Optional[User]:
        """Looks up a user by email case-insensitively with profiles eager-loaded."""
        stmt = (
            select(User)
            .options(
                joinedload(User.student_profile).joinedload(StudentProfile.active_resume),
                joinedload(User.officer_profile),
            )
            .where(func.lower(User.email) == func.lower(email.strip()))
        )
        return db.execute(stmt).scalar_one_or_none()

    @staticmethod
    def get_user_by_id(db: Session, user_id: uuid.UUID) -> Optional[User]:
        """Looks up a user by primary key UUID with profiles eager-loaded."""
        stmt = (
            select(User)
            .options(
                joinedload(User.student_profile).joinedload(StudentProfile.active_resume),
                joinedload(User.officer_profile),
            )
            .where(User.id == user_id)
        )
        return db.execute(stmt).scalar_one_or_none()

    @classmethod
    def register_user(cls, db: Session, payload: RegisterRequest) -> Tuple[User, str]:
        """Provisions a new User and corresponding profile in a single ACID database transaction.

        Raises:
            HTTPException(409): If an account with the provided email already exists.
        """
        canonical_email = payload.email.strip().lower()
        canonical_role = payload.role  # Normalized by Pydantic validator

        # Check for existing email case-insensitively
        existing = cls.get_user_by_email(db, canonical_email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )

        # Hash password securely
        hashed_password = get_password_hash(payload.password)

        try:
            # 1. Create primary User account
            user = User(
                email=canonical_email,
                hashed_password=hashed_password,
                role=canonical_role,
                is_active=True,
                is_verified=False,
            )
            db.add(user)
            db.flush()  # Populates user.id for foreign key assignment

            # 2. Create matching profile according to role
            if canonical_role == "student":
                profile = StudentProfile(
                    user_id=user.id,
                    full_name=payload.name.strip(),
                    college=payload.college.strip() if payload.college else "Engineering College",
                    department=payload.department.strip() if payload.department else "Computer Science",
                    graduation_year=payload.graduationYear or 2026,
                    readiness_score=0,
                )
                db.add(profile)
            else:
                profile = PlacementOfficerProfile(
                    user_id=user.id,
                    full_name=payload.name.strip(),
                    college=payload.college.strip() if payload.college else "Engineering College",
                    department=(
                        payload.department.strip()
                        if payload.department
                        else "Corporate Relations & Placement Cell"
                    ),
                    title="Placement Officer",
                )
                db.add(profile)

            db.commit()
            db.refresh(user)
        except Exception:
            db.rollback()
            raise

        # Generate signed access token
        token = create_access_token(
            data={
                "sub": str(user.id),
                "role": user.role,
                "email": user.email,
            }
        )
        return user, token

    @classmethod
    def authenticate_user(cls, db: Session, payload: LoginRequest) -> Tuple[User, str]:
        """Validates login credentials and returns authenticated user and JWT token.

        Raises:
            HTTPException(401): On invalid credentials or inactive account.
        """
        user = cls.get_user_by_email(db, payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Account is inactive. Please contact your placement administrator.",
                headers={"WWW-Authenticate": "Bearer"},
            )

        # Generate signed access token
        token = create_access_token(
            data={
                "sub": str(user.id),
                "role": user.role,
                "email": user.email,
            }
        )
        return user, token
