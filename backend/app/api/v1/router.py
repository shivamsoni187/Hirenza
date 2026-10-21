"""API v1 router aggregator.

Includes endpoints for authentication, students, jobs, candidates, matches, analytics, and interviews.
"""
from app.api.v1.api import api_router
from app.modules.interviews.router import router as interviews_module_router

__all__ = ["api_router", "interviews_module_router"]

