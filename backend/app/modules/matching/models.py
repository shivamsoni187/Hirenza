"""Matching database models.

Re-exports models from app.models.matching for modules.matching namespace compatibility.
"""
from app.models.matching import MatchReport, JobDrive, Resume, StudentProfile

__all__ = ["MatchReport", "JobDrive", "Resume", "StudentProfile"]
