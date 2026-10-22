"""Authentication API endpoints: register, login, and profile introspection."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import (
    ForgotPasswordRequest,
    GoogleAuthRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    Token,
    UserPublic,
    VerifyResetTokenRequest,
)
from app.modules.auth.service import AuthService, build_user_public
from app.modules.users.models import User

router = APIRouter(tags=["Authentication"])


@router.post(
    "/register",
    response_model=Token,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new student or placement officer account",
    description=(
        "Creates a new User and matching profile in a single database transaction. "
        "Enforces email uniqueness, hashes passwords securely, and returns an access token."
    ),
)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
) -> Token:
    """Registers a new user and returns a signed bearer access token with public profile."""
    user, token = AuthService.register_user(db, payload)
    return Token(
        access_token=token,
        token_type="bearer",
        user=build_user_public(user),
    )


@router.post(
    "/login",
    response_model=Token,
    status_code=status.HTTP_200_OK,
    summary="Authenticate user and obtain JWT access token",
    description="Validates email and password, returning an OAuth2 bearer token and user profile.",
)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
) -> Token:
    """Verifies credentials and returns a signed bearer access token with public profile."""
    user, token = AuthService.authenticate_user(db, payload)
    return Token(
        access_token=token,
        token_type="bearer",
        user=build_user_public(user),
    )


@router.post(
    "/google",
    response_model=Token,
    status_code=status.HTTP_200_OK,
    summary="Authenticate or register user with Google OAuth ID token",
    description="Validates Google ID token via Google library and signs in existing user or registers a new student.",
)
def google_auth(
    payload: GoogleAuthRequest,
    db: Session = Depends(get_db),
) -> Token:
    """Authenticates with verified Google identity and returns Placera access token."""
    user, token = AuthService.authenticate_or_register_google(db, payload)
    return Token(
        access_token=token,
        token_type="bearer",
        user=build_user_public(user),
    )


@router.post(
    "/forgot-password",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Request a password reset link",
    description="Sends an email with a secure, single-use, time-limited reset link. Protects against account enumeration.",
)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Initiates password reset process."""
    return AuthService.forgot_password(db, payload)


@router.post(
    "/verify-reset-token",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Verify validity of a password reset token",
    description="Checks whether the reset token exists, has not expired, and has not been used.",
)
def verify_reset_token(
    payload: VerifyResetTokenRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Validates reset token state before presenting new password form."""
    return AuthService.verify_reset_token(db, payload)


@router.post(
    "/reset-password",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
    summary="Reset password using a valid reset token",
    description="Atomically consumes the token, updates user password hash, and invalidates other pending tokens.",
)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Resets the account password."""
    return AuthService.reset_password(db, payload)


@router.get(
    "/me",
    response_model=UserPublic,
    status_code=status.HTTP_200_OK,
    summary="Retrieve current authenticated user profile",
    description="Inspects bearer token in Authorization header and returns sanitized public profile.",
)
def get_me(
    current_user: User = Depends(get_current_user),
) -> UserPublic:
    """Returns the profile of the currently authenticated bearer token owner."""
    return build_user_public(current_user)

