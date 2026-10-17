from fastapi import APIRouter
from typing import Optional

router = APIRouter()

@router.get("/rankings")
def get_candidate_rankings(job_id: Optional[str] = "job_01"):
    return [
        {"id": "cand_01", "name": "Aarav Sharma", "cgpa": 8.92, "match_score": 94, "status": "Interview Scheduled"},
        {"id": "cand_02", "name": "Ananya Iyer", "cgpa": 9.45, "match_score": 92, "status": "Shortlisted"},
        {"id": "cand_03", "name": "Rohan Varma", "cgpa": 8.65, "match_score": 88, "status": "Shortlisted"},
    ]
