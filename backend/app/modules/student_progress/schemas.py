"""Pydantic v2 schemas for Roadmap and Student Progress resources."""

import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, ConfigDict, Field


class RoadmapTopicRead(BaseModel):
    """Schema representing an individual milestone or topic in a roadmap phase."""

    id: uuid.UUID
    phase_id: Optional[uuid.UUID] = None
    title: str
    order_index: int
    is_completed: bool = False
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class RoadmapPhaseRead(BaseModel):
    """Schema representing a curriculum phase with nested topics and completion status."""

    id: uuid.UUID
    phase_number: int
    title: str
    duration: str
    description: str
    topics: List[RoadmapTopicRead] = Field(default_factory=list)
    completion_percentage: float = 0.0

    model_config = ConfigDict(from_attributes=True)


class TopicProgressToggleRequest(BaseModel):
    """Payload to toggle completion status of a roadmap topic."""

    is_completed: bool


# Backward compatibility alias
StudentTopicProgressUpdate = TopicProgressToggleRequest


class StudentTopicProgressRead(BaseModel):
    """Schema representing persisted student progress on a roadmap topic."""

    id: uuid.UUID
    student_id: uuid.UUID
    topic_id: uuid.UUID
    is_completed: bool
    completed_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class StudentReadinessResponse(BaseModel):
    """Schema representing the student dynamic readiness calculation and stats."""

    readiness_score: int
    completed_topics_count: int
    total_topics_count: int
    ats_score: Optional[int] = None
    cgpa: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


class StudentSkillGapRead(BaseModel):
    """Schema representing persisted skill gap diagnostics for students."""

    id: uuid.UUID
    student_id: uuid.UUID
    target_role: str
    job_id: Optional[uuid.UUID] = None
    overall_match_score: int
    summary: Optional[str] = None
    strong_skills: List[Dict[str, Any]] = Field(default_factory=list)
    gap_skills: List[Dict[str, Any]] = Field(default_factory=list)
    recommended_action: Optional[str] = None
    is_latest: bool = True
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
