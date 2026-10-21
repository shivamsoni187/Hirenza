"""Notification domain Pydantic v2 validation schemas."""

from datetime import datetime
from typing import List, Optional
import uuid
from pydantic import BaseModel, ConfigDict, Field


class NotificationRead(BaseModel):
    """Public read model for user notifications."""

    id: uuid.UUID
    user_id: uuid.UUID
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool
    read_at: Optional[datetime] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationListResponse(BaseModel):
    """Paginated list of notifications with metadata for client badges."""

    items: List[NotificationRead]
    total: int
    unread_count: int


class UnreadCountResponse(BaseModel):
    """Badge-ready unread notification count."""

    unread_count: int


class NotificationCreate(BaseModel):
    """Internal model for event-driven notification creation."""

    user_id: uuid.UUID
    type: str = Field(default="SYSTEM", max_length=50)
    title: str = Field(..., max_length=200)
    message: str
    link: Optional[str] = Field(default=None, max_length=512)
