"""Notification API endpoints with role-based and ownership authentication."""

from typing import Any, Dict
import uuid
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.modules.auth.dependencies import get_current_user
from app.modules.notifications.schemas import (
    NotificationListResponse,
    NotificationRead,
    UnreadCountResponse,
)
from app.modules.notifications.service import NotificationService
from app.modules.users.models import User

router = APIRouter(tags=["Notifications"])


@router.get(
    "",
    response_model=NotificationListResponse,
    status_code=status.HTTP_200_OK,
    summary="List notifications for the current authenticated user",
    description="Returns user-isolated, paginated notifications ordered by creation time descending.",
)
@router.get(
    "/",
    response_model=NotificationListResponse,
    status_code=status.HTTP_200_OK,
    include_in_schema=False,
)
def list_notifications(
    skip: int = Query(default=0, ge=0, description="Offset for pagination"),
    limit: int = Query(default=20, ge=1, le=100, description="Maximum items to return"),
    unread_only: bool = Query(default=False, description="Filter for unread items only"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> NotificationListResponse:
    """Lists current user's notifications."""
    items, total, unread_count = NotificationService.get_user_notifications(
        db=db,
        user_id=current_user.id,
        skip=skip,
        limit=limit,
        unread_only=unread_only,
    )
    return NotificationListResponse(
        items=[NotificationRead.model_validate(item) for item in items],
        total=total,
        unread_count=unread_count,
    )


@router.get(
    "/unread-count",
    response_model=UnreadCountResponse,
    status_code=status.HTTP_200_OK,
    summary="Get unread notification count for badge rendering",
    description="Returns the total number of unread notifications for the authenticated user.",
)
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UnreadCountResponse:
    """Returns badge count of unread notifications."""
    count = NotificationService.get_unread_count(db=db, user_id=current_user.id)
    return UnreadCountResponse(unread_count=count)


@router.patch(
    "/read-all",
    response_model=Dict[str, Any],
    status_code=status.HTTP_200_OK,
    summary="Mark all user notifications as read",
    description="Updates all unread notifications belonging to the current user to read.",
)
def mark_all_read(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Dict[str, Any]:
    """Marks all user notifications as read."""
    count = NotificationService.mark_all_as_read(db=db, user_id=current_user.id)
    return {
        "message": f"Successfully marked {count} notifications as read.",
        "marked_count": count,
    }


@router.patch(
    "/{notification_id}/read",
    response_model=NotificationRead,
    status_code=status.HTTP_200_OK,
    summary="Mark a specific notification as read",
    description="Updates a single user-owned notification to read. Enforces strict ownership checks.",
)
def mark_notification_read(
    notification_id: uuid.UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> NotificationRead:
    """Marks a single notification as read."""
    notification = NotificationService.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user.id,
    )
    return NotificationRead.model_validate(notification)
