"""Legacy api.py router bridge to preserve existing imports."""

from app.api.v1.router import api_router

__all__ = ["api_router"]
