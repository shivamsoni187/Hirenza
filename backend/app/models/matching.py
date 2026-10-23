"""Compatibility re-exports for canonical Hirenza domain models.

Imports the authoritative SQLAlchemy 2.0 models from domain modules
to maintain backward compatibility without duplicate table registrations.
"""

from app.modules.jobs.models import JobDrive
from app.modules.matching.models import MatchReport
from app.modules.resumes.models import Resume
from app.modules.users.models import StudentProfile, User

__all__ = [
    "JobDrive",
    "MatchReport",
    "Resume",
    "StudentProfile",
    "User",
]
