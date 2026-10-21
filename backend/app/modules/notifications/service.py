"""Notification domain business logic service."""

from datetime import datetime, timezone
import logging
from typing import List, Optional, Tuple
import uuid
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.modules.notifications.models import Notification

logger = logging.getLogger("placera.notifications")


class NotificationService:
    """Service handling real, persistent, user-isolated notification operations."""

    @staticmethod
    def create_notification(
        db: Session,
        user_id: uuid.UUID,
        type: str,
        title: str,
        message: str,
        link: Optional[str] = None,
        commit: bool = True,
    ) -> Notification:
        """Creates and stores a database notification for a specific recipient user."""
        notification = Notification(
            user_id=user_id,
            type=type,
            title=title,
            message=message,
            link=link,
            is_read=False,
            created_at=datetime.now(timezone.utc),
        )
        if hasattr(db, "add"):
            db.add(notification)
        if commit:
            if hasattr(db, "commit"):
                db.commit()
            if hasattr(db, "refresh"):
                db.refresh(notification)
        else:
            if hasattr(db, "flush"):
                db.flush()

        logger.info(
            "Created notification %s for user %s [type=%s]",
            notification.id,
            user_id,
            type,
        )
        return notification

    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: uuid.UUID,
        skip: int = 0,
        limit: int = 20,
        unread_only: bool = False,
    ) -> Tuple[List[Notification], int, int]:
        """Fetches paginated notifications for the specified user, newest first.

        Returns:
            Tuple of (items, total_count, unread_count).
        """
        # Calculate unread count
        unread_stmt = select(func.count(Notification.id)).where(
            Notification.user_id == user_id,
            Notification.is_read == False,  # noqa: E712
        )
        unread_count = db.execute(unread_stmt).scalar() or 0

        # Base query for user
        query = select(Notification).where(Notification.user_id == user_id)
        if unread_only:
            query = query.where(Notification.is_read == False)  # noqa: E712

        # Total count for the filter
        total_stmt = select(func.count()).select_from(query.subquery())
        total = db.execute(total_stmt).scalar() or 0

        # Paginated items
        items_stmt = query.order_by(Notification.created_at.desc()).offset(skip).limit(limit)
        items = list(db.execute(items_stmt).scalars().all())

        return items, total, unread_count

    @staticmethod
    def get_unread_count(db: Session, user_id: uuid.UUID) -> int:
        """Retrieves total unread notification count for a user."""
        stmt = select(func.count(Notification.id)).where(
            Notification.user_id == user_id,
            Notification.is_read == False,  # noqa: E712
        )
        return db.execute(stmt).scalar() or 0

    @staticmethod
    def mark_as_read(db: Session, notification_id: uuid.UUID, user_id: uuid.UUID) -> Notification:
        """Marks a single user-owned notification as read. Enforces strict ownership."""
        stmt = select(Notification).where(
            Notification.id == notification_id,
            Notification.user_id == user_id,
        )
        notification = db.execute(stmt).scalar_one_or_none()

        if not notification:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Notification not found.",
            )

        if not notification.is_read:
            notification.is_read = True
            notification.read_at = datetime.now(timezone.utc)
            db.commit()
            db.refresh(notification)

        return notification

    @staticmethod
    def mark_all_as_read(db: Session, user_id: uuid.UUID) -> int:
        """Marks all pending unread notifications for a user as read."""
        stmt = select(Notification).where(
            Notification.user_id == user_id,
            Notification.is_read == False,  # noqa: E712
        )
        unread_items = db.execute(stmt).scalars().all()
        now = datetime.now(timezone.utc)

        count = 0
        for item in unread_items:
            item.is_read = True
            item.read_at = now
            count += 1

        if count > 0:
            db.commit()

        return count
