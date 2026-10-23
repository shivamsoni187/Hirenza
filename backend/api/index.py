"""Vercel Serverless Function entry point for Hirenza FastAPI backend.

Imports and exposes the existing FastAPI application instance from app.main.
"""

import sys
from pathlib import Path

# Add backend directory to module search path so app package is discoverable
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.main import app

# Expose app for Vercel Python runtime
__all__ = ["app"]
