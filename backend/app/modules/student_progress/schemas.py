"""Pydantic v2 schemas for Roadmap and Student Progress resources."""

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict


class RoadmapTopicRead(BaseModel):
    id: uuid.UUID
    phase_id: uuid.UUID
    title: str
    order_index: int
    is_completed: bool = False

    model_config = ConfigDict(from_attributes=True)


class RoadmapPhaseRead(BaseModel):
    id: uuid.UUID
    phase_number: int
    title: str
    duration: str
    description: str
    topics: List[RoadmapTopicRead] = []

    model_config = ConfigDict(from_attributes=True)


class StudentTopicProgressUpdate(BaseModel):
    is_completed: bool


class StudentTopicProgressRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    topic_id: uuid.UUID
    is_completed: bool
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class StudentSkillGapRead(BaseModel):
    id: uuid.UUID
    student_id: uuid.UUID
    target_role: str
    job_id: Optional[uuid.UUID] = None
    overall_match_score: int
    summary: Optional[str] = None
    strong_skills: List[Dict[str, Any]] = []
    gap_skills: List[Dict[str, Any]] = []
    recommended_action: Optional[str] = None
    is_latest: bool = True
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
