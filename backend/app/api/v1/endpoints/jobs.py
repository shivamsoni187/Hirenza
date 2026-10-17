from fastapi import APIRouter
from pydantic import BaseModel
from typing import List, Optional

router = APIRouter()

class JobCreate(BaseModel):
    title: str
    company: str
    location: str
    salary: str
    min_cgpa: float
    skills_required: List[str]
    description: Optional[str] = ""

@router.get("/")
def list_jobs():
    return [
        {
            "id": "job_01",
            "title": "Software Development Engineer - I",
            "company": "NexusCloud Technologies",
            "salary": "₹18 - ₹24 LPA",
            "skills": ["React", "FastAPI", "Python", "PostgreSQL", "Docker"],
            "status": "Active",
            "applicants": 142,
        },
        {
            "id": "job_02",
            "title": "Applied AI / Machine Learning Engineer",
            "company": "NeuralMatrix Labs",
            "salary": "₹22 - ₹30 LPA",
            "skills": ["Python", "PyTorch", "LangChain", "Vector DBs"],
            "status": "Active",
            "applicants": 98,
        },
    ]

@router.post("/")
def create_job(payload: JobCreate):
    return {
        "id": "job_new_123",
        "message": "Campus drive created successfully",
        "job": payload,
    }
