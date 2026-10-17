from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr
from typing import Optional

router = APIRouter()

class LoginRequest(BaseModel):
    email: EmailStr
    password: str
    role: str = "student"

class RegisterRequest(BaseModel):
    name: str
    email: EmailStr
    password: str
    role: str = "student"
    college: Optional[str] = "Engineering College"
    department: Optional[str] = "Computer Science"
    graduationYear: Optional[str] = "2026"

@router.post("/login")
def login(payload: LoginRequest):
    return {
        "access_token": f"jwt_mock_token_{payload.role}",
        "token_type": "bearer",
        "user": {
            "email": payload.email,
            "role": payload.role,
            "name": "Aarav Sharma" if payload.role == "student" else "Dr. Priya Nandakumar",
        }
    }

@router.post("/register")
def register(payload: RegisterRequest):
    return {
        "message": "User registered successfully",
        "user": {
            "name": payload.name,
            "email": payload.email,
            "role": payload.role,
            "college": payload.college,
            "department": payload.department,
        }
    }
