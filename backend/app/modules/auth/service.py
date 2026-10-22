from datetime import datetime, timedelta, timezone
import hashlib
import logging
import re
import secrets
import time
from typing import Dict, List, Optional, Tuple
import uuid
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.core.email import is_smtp_configured, send_password_reset_email
from app.core.security import create_access_token, get_password_hash, verify_password
from app.modules.auth.models import PasswordResetToken
from app.modules.auth.schemas import (
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    UserPublic,
    VerifyResetTokenRequest,
)
from app.modules.users.models import PlacementOfficerProfile, StudentProfile, User

logger = logging.getLogger("placera.auth")

ADMISSION_NUMBER_REGEX = re.compile(r"^[0-9]{4}[A-Z]{4}[0-9]{3}$")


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
        admissionNumber=user.student_profile.admission_number if user.role == "student" and user.student_profile else None,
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

        # Validate admission number for student accounts
        normalized_adm = None
        if canonical_role == "student":
            if not payload.admission_number or not payload.admission_number.strip():
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="College admission number is mandatory for student registration (e.g. 2024BTCS073).",
                )
            normalized_adm = payload.admission_number.strip().upper()
            if not ADMISSION_NUMBER_REGEX.match(normalized_adm):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Invalid college admission number format. Expected 4 digits year, 4 uppercase letters program, and 3 digits roll number (e.g. 2024BTCS073).",
                )
            existing_adm = db.execute(
                select(StudentProfile).where(StudentProfile.admission_number == normalized_adm)
            ).scalar_one_or_none()
            if existing_adm:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This college admission number is already registered to an existing account.",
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
                    admission_number=normalized_adm,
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

    _forgot_password_history: Dict[str, List[float]] = {}

    @classmethod
    def forgot_password(cls, db: Session, payload: ForgotPasswordRequest) -> MessageResponse:
        """Processes a password reset request.

        Generates a single-use, time-limited cryptographic token, stores its SHA-256 hash,
        and sends the recovery link via configured SMTP. Returns an identical generic success
        message regardless of account existence to prevent enumeration.
        """
        if not is_smtp_configured():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Email delivery service is not configured on this server.",
            )

        canonical_email = payload.email.strip().lower()

        # Rate limit: max 3 requests per 10 minutes per email
        now_ts = time.time()
        cls._forgot_password_history[canonical_email] = [
            ts for ts in cls._forgot_password_history.get(canonical_email, []) if now_ts - ts < 600
        ]
        if len(cls._forgot_password_history[canonical_email]) >= 3:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many password reset requests. Please wait a few minutes before trying again.",
            )
        cls._forgot_password_history[canonical_email].append(now_ts)

        user = cls.get_user_by_email(db, canonical_email)

        if user and user.is_active:
            # Generate 256-bit cryptographically secure raw token
            raw_token = secrets.token_urlsafe(32)
            token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()

            # Revoke previous unconsumed tokens for this user
            existing_tokens = (
                db.execute(
                    select(PasswordResetToken).where(
                        PasswordResetToken.user_id == user.id,
                        PasswordResetToken.is_consumed == False,  # noqa: E712
                    )
                )
                .scalars()
                .all()
            )
            for t in existing_tokens:
                t.is_consumed = True

            expires_at = datetime.now(timezone.utc) + timedelta(minutes=settings.RESET_TOKEN_EXPIRE_MINUTES)
            reset_record = PasswordResetToken(
                user_id=user.id,
                token_hash=token_hash,
                expires_at=expires_at,
                is_consumed=False,
            )
            db.add(reset_record)
            db.commit()

            reset_link = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={raw_token}"
            success, detail = send_password_reset_email(user.email, reset_link)
            if not success:
                logger.error("Failed to send reset email to user %s: %s", user.id, detail)

        return MessageResponse(
            message="If an account exists with that email address, password reset instructions have been sent."
        )

    @classmethod
    def verify_reset_token(cls, db: Session, payload: VerifyResetTokenRequest) -> MessageResponse:
        """Verifies if a raw reset token is present, unconsumed, and not expired."""
        token_hash = hashlib.sha256(payload.token.strip().encode("utf-8")).hexdigest()
        stmt = select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
        record = db.execute(stmt).scalar_one_or_none()

        if not record or record.is_consumed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset link is invalid or has already been used.",
            )

        now = datetime.now(timezone.utc)
        exp = record.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)

        if exp < now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset link has expired. Please request a new one.",
            )

        return MessageResponse(message="Password reset token is valid.")

    @classmethod
    def reset_password(cls, db: Session, payload: ResetPasswordRequest) -> MessageResponse:
        """Consumes a valid reset token and atomically updates user password hash."""
        token_hash = hashlib.sha256(payload.token.strip().encode("utf-8")).hexdigest()
        stmt = select(PasswordResetToken).where(PasswordResetToken.token_hash == token_hash)
        record = db.execute(stmt).scalar_one_or_none()

        if not record or record.is_consumed:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset link is invalid or has already been used.",
            )

        now = datetime.now(timezone.utc)
        exp = record.expires_at
        if exp.tzinfo is None:
            exp = exp.replace(tzinfo=timezone.utc)

        if exp < now:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password reset link has expired. Please request a new one.",
            )

        user = cls.get_user_by_id(db, record.user_id)
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Associated user account is invalid or deactivated.",
            )

        # Mark token consumed and update password hash atomically
        record.is_consumed = True
        user.hashed_password = get_password_hash(payload.new_password)

        # Revoke all remaining tokens for this user
        existing_tokens = (
            db.execute(
                select(PasswordResetToken).where(
                    PasswordResetToken.user_id == user.id,
                    PasswordResetToken.is_consumed == False,  # noqa: E712
                )
            )
            .scalars()
            .all()
        )
        for t in existing_tokens:
            t.is_consumed = True

        db.commit()

        return MessageResponse(
            message="Your password has been reset successfully. You can now log in with your new credentials."
        )

    @classmethod
    def authenticate_or_register_google(
        cls, db: Session, payload: GoogleAuthRequest
    ) -> Tuple[User, str]:
        """Validates Google ID token and authenticates or provisions student account.

        Enforces:
        1. Google signature, issuer, audience, and expiration verification.
        2. Verified email claim.
        3. Safe account linking: prevents account takeover if already linked to another Google ID.
        4. Strict role authorization: public Google registration ALWAYS creates a 'student' account.
        """
        if not settings.GOOGLE_CLIENT_ID or not settings.GOOGLE_CLIENT_ID.strip():
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Google Sign-In is not configured on this server.",
            )

        try:
            from google.auth.transport import requests as google_requests
            from google.oauth2 import id_token

            id_info = id_token.verify_oauth2_token(
                payload.id_token.strip(),
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID.strip(),
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Google ID token verification failed: {str(exc)}",
                headers={"WWW-Authenticate": "Bearer"},
            )

        email = id_info.get("email")
        if not email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google token payload does not contain an email address.",
            )

        email_verified = id_info.get("email_verified", False)
        if not email_verified:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google account email is not verified by Google.",
            )

        google_sub = id_info.get("sub")
        if not google_sub:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Google token payload does not contain a subject identifier.",
            )

        name = id_info.get("name") or email.split("@")[0]
        picture = id_info.get("picture")
        canonical_email = email.strip().lower()

        # Check if user already exists
        user = cls.get_user_by_email(db, canonical_email)
        if user:
            if not user.is_active:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Account is inactive. Please contact your placement administrator.",
                )

            # Prevent hijacking an account linked to another Google sub
            if user.google_id and user.google_id != google_sub:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This Placera account is linked to a different Google account.",
                )

            # Link Google identity
            if not user.google_id:
                user.google_id = google_sub
                user.is_verified = True
                if not user.auth_provider or user.auth_provider == "email":
                    user.auth_provider = "google"

            # Populate avatar if empty
            if picture:
                if user.role == "student" and user.student_profile and not user.student_profile.avatar_url:
                    user.student_profile.avatar_url = picture
                elif user.role == "placement_officer" and user.officer_profile and not user.officer_profile.avatar_url:
                    user.officer_profile.avatar_url = picture

            db.commit()
            db.refresh(user)
        else:
            # Provisions a new student. Non-students cannot register through public Google sign-in.
            if not payload.admission_number or not payload.admission_number.strip():
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="College admission number is required for new student registration (e.g. 2024BTCS073).",
                )
            adm = payload.admission_number.strip().upper()
            if not ADMISSION_NUMBER_REGEX.match(adm):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Invalid college admission number format. Expected 4 digits year, 4 uppercase letters program, and 3 digits roll number (e.g. 2024BTCS073).",
                )
            existing_adm = db.execute(
                select(StudentProfile).where(StudentProfile.admission_number == adm)
            ).scalar_one_or_none()
            if existing_adm:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="This college admission number is already registered to an existing account.",
                )

            random_password_hash = get_password_hash(secrets.token_urlsafe(32))
            try:
                user = User(
                    email=canonical_email,
                    hashed_password=random_password_hash,
                    role="student",
                    is_active=True,
                    is_verified=True,
                    auth_provider="google",
                    google_id=google_sub,
                )
                db.add(user)
                db.flush()

                profile = StudentProfile(
                    user_id=user.id,
                    full_name=name.strip(),
                    admission_number=adm,
                    avatar_url=picture,
                    college="Engineering College",
                    department="Computer Science",
                    graduation_year=2026,
                    readiness_score=0,
                )
                db.add(profile)
                db.commit()
                db.refresh(user)
            except Exception:
                db.rollback()
                raise

        token = create_access_token(
            data={
                "sub": str(user.id),
                "role": user.role,
                "email": user.email,
            }
        )
        return user, token

