"""Student progress and learning roadmap service business logic."""

import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.seed_roadmap import seed_roadmap
from app.modules.resumes.models import Resume
from app.modules.student_progress.models import (
    RoadmapPhase,
    RoadmapTopic,
    StudentTopicProgress,
)
from app.modules.student_progress.schemas import RoadmapPhaseRead, RoadmapTopicRead
from app.modules.users.models import StudentProfile


class StudentProgressService:
    """Service layer for roadmap curricula, student milestone progress, and dynamic readiness calculation."""

    @classmethod
    def get_roadmap(
        cls,
        db: Session,
        student_id: Optional[uuid.UUID] = None,
    ) -> List[RoadmapPhaseRead]:
        """Queries all RoadmapPhase records ordered by phase_number, joined with topics ordered by order_index.

        If student_id is provided, checks StudentTopicProgress to compute is_completed for each topic
        and completion percentage for each phase.
        """
        # Ensure roadmap is populated if database is freshly initialized
        phase_count = db.execute(select(func.count(RoadmapPhase.id))).scalar() or 0
        if phase_count == 0:
            seed_roadmap(db)

        phases = (
            db.execute(
                select(RoadmapPhase).order_by(RoadmapPhase.phase_number.asc())
            )
            .scalars()
            .all()
        )

        progress_map: Dict[uuid.UUID, StudentTopicProgress] = {}
        if student_id:
            progress_records = (
                db.execute(
                    select(StudentTopicProgress).where(
                        StudentTopicProgress.student_id == student_id
                    )
                )
                .scalars()
                .all()
            )
            progress_map = {p.topic_id: p for p in progress_records}

        result: List[RoadmapPhaseRead] = []
        for phase in phases:
            # Sort topics by order_index
            sorted_topics = sorted(phase.topics, key=lambda t: t.order_index)
            topics_read: List[RoadmapTopicRead] = []

            for topic in sorted_topics:
                prog = progress_map.get(topic.id) if student_id else None
                is_completed = bool(prog.is_completed) if prog else False
                completed_at = prog.completed_at if (prog and is_completed) else None

                topics_read.append(
                    RoadmapTopicRead(
                        id=topic.id,
                        phase_id=topic.phase_id,
                        title=topic.title,
                        order_index=topic.order_index,
                        is_completed=is_completed,
                        completed_at=completed_at,
                    )
                )

            total_topics = len(topics_read)
            completed_topics = sum(1 for t in topics_read if t.is_completed)
            completion_pct = (
                round((completed_topics / total_topics) * 100.0, 2)
                if total_topics > 0
                else 0.0
            )

            result.append(
                RoadmapPhaseRead(
                    id=phase.id,
                    phase_number=phase.phase_number,
                    title=phase.title,
                    duration=phase.duration,
                    description=phase.description,
                    topics=topics_read,
                    completion_percentage=completion_pct,
                )
            )

        return result

    @classmethod
    def toggle_topic_progress(
        cls,
        db: Session,
        student_id: uuid.UUID,
        topic_id: uuid.UUID,
        is_completed: bool,
    ) -> StudentTopicProgress:
        """Inserts or updates the StudentTopicProgress row for (student_id, topic_id).

        If is_completed=True, sets completed_at to the current timestamp.
        Raises HTTP 404 if the topic does not exist.
        """
        topic = db.execute(
            select(RoadmapTopic).where(RoadmapTopic.id == topic_id)
        ).scalar_one_or_none()

        if not topic:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Roadmap topic with id '{topic_id}' not found",
            )

        progress = db.execute(
            select(StudentTopicProgress).where(
                StudentTopicProgress.student_id == student_id,
                StudentTopicProgress.topic_id == topic_id,
            )
        ).scalar_one_or_none()

        now = datetime.now(timezone.utc)
        if progress:
            progress.is_completed = is_completed
            progress.completed_at = now if is_completed else None
        else:
            progress = StudentTopicProgress(
                id=uuid.uuid4(),
                student_id=student_id,
                topic_id=topic_id,
                is_completed=is_completed,
                completed_at=now if is_completed else None,
            )
            db.add(progress)

        db.commit()
        db.refresh(progress)

        # Update student profile readiness score
        try:
            cls.calculate_readiness_score(db, student_id)
        except Exception:
            pass

        return progress

    @classmethod
    def calculate_readiness_score(
        cls,
        db: Session,
        student_id: uuid.UUID,
    ) -> Dict[str, Any]:
        """Calculates a dynamic readiness score (0-100) using:

        - Resume ATS score from StudentProfile.active_resume (40% weight).
        - Roadmap topic completion percentage (40% weight).
        - CGPA normalization from StudentProfile.cgpa (20% weight).
        """
        # Ensure roadmap topics exist
        total_topics = db.execute(select(func.count(RoadmapTopic.id))).scalar() or 0
        if total_topics == 0:
            seed_roadmap(db)
            total_topics = db.execute(select(func.count(RoadmapTopic.id))).scalar() or 0

        # Topic completion percentage
        completed_topics = (
            db.execute(
                select(func.count(StudentTopicProgress.id)).where(
                    StudentTopicProgress.student_id == student_id,
                    StudentTopicProgress.is_completed.is_(True),
                )
            ).scalar()
            or 0
        )

        topic_pct = (completed_topics / total_topics * 100.0) if total_topics > 0 else 0.0

        # Student profile data
        profile = db.execute(
            select(StudentProfile).where(StudentProfile.user_id == student_id)
        ).scalar_one_or_none()

        ats_score: Optional[int] = None
        if profile and profile.active_resume_id:
            active_resume = db.execute(
                select(Resume).where(Resume.id == profile.active_resume_id)
            ).scalar_one_or_none()
            if active_resume and active_resume.ats_score is not None:
                ats_score = int(active_resume.ats_score)

        if ats_score is None:
            # Fallback to latest parsed resume with ats_score
            fallback_resume = db.execute(
                select(Resume)
                .where(
                    Resume.student_id == student_id,
                    Resume.ats_score.isnot(None),
                )
                .order_by(Resume.created_at.desc())
            ).scalars().first()
            if fallback_resume and fallback_resume.ats_score is not None:
                ats_score = int(fallback_resume.ats_score)

        ats_component = float(ats_score) if ats_score is not None else 0.0

        # CGPA normalization (0.0 - 10.0 scale normalized to 0 - 100)
        cgpa_val: Optional[float] = None
        if profile and profile.cgpa is not None:
            cgpa_val = float(profile.cgpa)

        cgpa_component = (
            min(100.0, max(0.0, cgpa_val * 10.0)) if cgpa_val is not None else 0.0
        )

        # Weighted calculation: 40% ATS + 40% Roadmap + 20% CGPA
        raw_score = (ats_component * 0.40) + (topic_pct * 0.40) + (cgpa_component * 0.20)
        readiness_score = max(0, min(100, int(round(raw_score))))

        # Persist updated readiness score to student profile if present
        if profile:
            profile.readiness_score = readiness_score
            db.commit()
            db.refresh(profile)

        return {
            "readiness_score": readiness_score,
            "completed_topics_count": completed_topics,
            "total_topics_count": total_topics,
            "ats_score": ats_score,
            "cgpa": cgpa_val,
        }

    async def compute_skill_gap(self, student_id: str, target_role: str):
        """Placeholder for async skill gap computations."""
        raise NotImplementedError(
            "Student progress skill gap calculations will be implemented in the respective phase."
        )
