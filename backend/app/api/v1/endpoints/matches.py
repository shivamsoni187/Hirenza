from fastapi import APIRouter
from typing import Optional

router = APIRouter()

@router.get("/report")
def get_match_report(job_id: str, candidate_id: str):
    return {
        "job_id": job_id,
        "candidate_id": candidate_id,
        "overall_match_score": 94,
        "skills_match": 95,
        "experience_fit": 92,
        "academic_fit": 96,
        "culture_fit": 90,
        "matching_keywords": ["React", "FastAPI", "Python", "PostgreSQL", "Docker"],
        "missing_keywords": ["Kubernetes", "AWS Lambda"],
    }
