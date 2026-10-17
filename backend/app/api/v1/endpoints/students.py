from fastapi import APIRouter, UploadFile, File
from typing import Optional

router = APIRouter()

@router.get("/me")
def get_current_student():
    return {
        "id": "usr_101",
        "name": "Aarav Sharma",
        "email": "aarav.sharma@placera.edu",
        "department": "Computer Science & Engineering",
        "cgpa": 8.92,
        "readinessScore": 88,
        "targetRole": "Full Stack AI Engineer",
    }

@router.post("/resume-upload")
async def upload_resume(file: UploadFile = File(...)):
    # Simulates semantic NER parsing pipeline
    return {
        "filename": file.filename,
        "status": "parsed",
        "ats_score": 94,
        "extracted_skills": ["React", "FastAPI", "Python", "Docker", "PostgreSQL", "Git"],
        "cgpa": 8.92,
    }

@router.get("/skill-gap")
def get_skill_gap(target: Optional[str] = None):
    return {
        "target_role": target or "Full Stack AI Engineer",
        "match_percentage": 88,
        "gap_skills": [
            {"name": "Docker & Containerization", "priority": "High", "impact": "+6%"},
            {"name": "Vector Databases (Pinecone/Milvus)", "priority": "High", "impact": "+5%"},
            {"name": "Distributed Caching (Redis)", "priority": "Medium", "impact": "+4%"},
        ],
    }

@router.get("/roadmap")
def get_learning_roadmap():
    return {
        "phases_count": 4,
        "active_phase": "Phase 1: Containerization & Microservices",
        "estimated_completion_weeks": 8,
    }
