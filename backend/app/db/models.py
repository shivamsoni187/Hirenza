"""Database model registry.

Imports all SQLAlchemy declarative models so that Base.metadata and
mapper relationships across domain modules are fully initialized.
"""

from app.db.base import Base
from app.modules.users.models import User, StudentProfile, PlacementOfficerProfile
from app.modules.resumes.models import Resume
from app.modules.jobs.models import JobDrive
from app.modules.applications.models import Application
from app.modules.matching.models import MatchReport
from app.modules.student_progress.models import (
    RoadmapPhase,
    RoadmapTopic,
    StudentTopicProgress,
    StudentSkillGap,
)
from app.modules.interviews.models import InterviewQuestion, InterviewAttempt
from app.modules.auth.models import PasswordResetToken
from app.modules.notifications.models import Notification

__all__ = [
    "Base",
    "User",
    "StudentProfile",
    "PlacementOfficerProfile",
    "Resume",
    "JobDrive",
    "Application",
    "MatchReport",
    "RoadmapPhase",
    "RoadmapTopic",
    "StudentTopicProgress",
    "StudentSkillGap",
    "InterviewQuestion",
    "InterviewAttempt",
    "PasswordResetToken",
    "Notification",
]
