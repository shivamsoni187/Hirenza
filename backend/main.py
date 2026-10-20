"""Application entry point forwarding to app.main:app.

Allows running either:
    uvicorn app.main:app --reload
or
    uvicorn main:app --reload
"""

import uvicorn
from app.core.config import settings
from app.main import app

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
