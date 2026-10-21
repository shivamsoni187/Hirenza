"""Notification domain module."""

from app.modules.notifications.models import Notification
from app.modules.notifications.router import router
from app.modules.notifications.service import NotificationService

__all__ = ["Notification", "NotificationService", "router"]
