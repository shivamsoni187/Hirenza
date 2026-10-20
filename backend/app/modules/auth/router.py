"""Authentication API endpoints: register, login, and profile introspection."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.auth.schemas import LoginRequest, RegisterRequest, Token, UserPublic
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
