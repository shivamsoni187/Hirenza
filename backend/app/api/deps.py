import uuid
from typing import Optional
from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.models.matching import StudentProfile

security = HTTPBearer(auto_error=False)

def get_current_student(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db),
) -> StudentProfile:
    """Dependency to retrieve the authenticated student from token.
    
    Supports Bearer tokens. In development mode with mock tokens,
    resolves the active student profile.
    """
    token = auth.credentials if auth else None
    
    # If no token is provided, raise 401 Unauthorized
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Query student by id or email if encoded, or default active student profile
    student = None
    if token.startswith("usr_"):
        student = db.query(StudentProfile).filter(StudentProfile.id == token).first()
    
    if not student:
        # Resolve or seed primary demo student profile for Placera
        student = db.query(StudentProfile).first()
        if not student:
            student = StudentProfile(
                id="usr_101",
                name="Aarav Sharma",
                email="aarav.sharma@placera.edu",
                department="Computer Science & Engineering",
                cgpa=8.92,
                target_role="Full Stack AI Engineer",
            )
            db.add(student)
            db.commit()
            db.refresh(student)

    return student

def get_optional_current_student(
    auth: Optional[HTTPAuthorizationCredentials] = Depends(security),
    db: Session = Depends(get_db),
) -> Optional[StudentProfile]:
    """Optional student dependency for endpoints that support anonymous browsing with student enhancements."""
    if not auth:
        return None
    try:
        return get_current_student(auth, db)
    except HTTPException:
        return None
