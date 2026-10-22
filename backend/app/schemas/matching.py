from typing import List, Optional
from pydantic import BaseModel, ConfigDict


class MatchReportResponse(BaseModel):
    job_id: str
    candidate_id: str
    overall_match_score: float
    skills_match: float
    experience_fit: float
    academic_fit: float
    culture_fit: float
    matching_keywords: List[str]
    missing_keywords: List[str]
    is_latest: bool = True

    model_config = ConfigDict(from_attributes=True)
