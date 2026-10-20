"""Idempotent seed script for curriculum roadmap phases and topics.

Populates the 4 foundational placement preparation phases and 12 milestone topics
matching frontend mock data (frontend/src/data/mockData.js).

Idempotent: can be executed safely multiple times without creating duplicate records.
Operates within a single database transaction.

Usage:
    python -m app.db.seed_roadmap
"""

import sys
from typing import Any, Dict, List, Optional
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import models  # noqa: F401
from app.db.session import SessionLocal
from app.modules.student_progress.models import RoadmapPhase, RoadmapTopic

CURATED_ROADMAP_PHASES: List[Dict[str, Any]] = [
    {
        "phase_number": 1,
        "title": "Containerization & Microservices Mastery",
        "duration": "Week 1 - 2",
        "description": "Learn to containerize FastAPI + React applications and orchestrate them with Docker Compose.",
        "topics": [
            {
                "order_index": 1,
                "title": "Dockerfile multi-stage builds for React & Python",
            },
            {
                "order_index": 2,
                "title": "Docker Compose network isolation & volumes",
            },
            {
                "order_index": 3,
                "title": "Deploying containerized apps to AWS ECS/Render",
            },
        ],
    },
    {
        "phase_number": 2,
        "title": "Vector Search & Retrieval-Augmented Generation (RAG)",
        "duration": "Week 3 - 4",
        "description": "Connect embeddings, vector indexing, and LangChain/LlamaIndex pipelines to your FastAPI backend.",
        "topics": [
            {
                "order_index": 1,
                "title": "Understanding OpenAI & HuggingFace Embeddings",
            },
            {
                "order_index": 2,
                "title": "Vector DB setup with Chroma & Pinecone",
            },
            {
                "order_index": 3,
                "title": "Building hybrid keyword + semantic search for resumes",
            },
        ],
    },
    {
        "phase_number": 3,
        "title": "Distributed Caching & High Throughput System Design",
        "duration": "Week 5 - 6",
        "description": "Architect systems handling 10k+ concurrent requests using Redis cache-aside patterns and rate limiting.",
        "topics": [
            {
                "order_index": 1,
                "title": "Redis cache invalidation & session store",
            },
            {
                "order_index": 2,
                "title": "Designing a scalable URL shortener / Job matching engine",
            },
            {
                "order_index": 3,
                "title": "Database indexing, query optimization, and sharding basics",
            },
        ],
    },
    {
        "phase_number": 4,
        "title": "Placement Mock Interview Drills & Capstone",
        "duration": "Week 7 - 8",
        "description": "Simulate live coding rounds, behavioral STAR method questions, and present full portfolio projects.",
        "topics": [
            {
                "order_index": 1,
                "title": "Live coding data structures: Graphs & Dynamic Programming",
            },
            {
                "order_index": 2,
                "title": "Behavioral interview prep with AI video simulator",
            },
            {
                "order_index": 3,
                "title": "Final resume audit and 1-click campus application push",
            },
        ],
    },
]


def seed_roadmap(db_session: Optional[Session] = None) -> Dict[str, int]:
    """Seeds the 4 roadmap phases and 12 topics idempotently within a transaction."""
    own_session = False
    if db_session is None:
        db_session = SessionLocal()
        own_session = True

    phases_created = 0
    phases_updated = 0
    topics_created = 0
    topics_updated = 0

    try:
        for phase_data in CURATED_ROADMAP_PHASES:
            phase_num = phase_data["phase_number"]
            topics_data = phase_data["topics"]

            # Query existing phase by unique phase_number
            existing_phase = db_session.execute(
                select(RoadmapPhase).where(RoadmapPhase.phase_number == phase_num)
            ).scalar_one_or_none()

            if existing_phase:
                existing_phase.title = phase_data["title"]
                existing_phase.duration = phase_data["duration"]
                existing_phase.description = phase_data["description"]
                phase_obj = existing_phase
                phases_updated += 1
            else:
                phase_obj = RoadmapPhase(
                    phase_number=phase_num,
                    title=phase_data["title"],
                    duration=phase_data["duration"],
                    description=phase_data["description"],
                )
                db_session.add(phase_obj)
                db_session.flush()  # Generate UUID for FK relationship
                phases_created += 1

            # Seed topics for this phase
            for topic_data in topics_data:
                order_idx = topic_data["order_index"]
                topic_title = topic_data["title"]

                existing_topic = db_session.execute(
                    select(RoadmapTopic).where(
                        RoadmapTopic.phase_id == phase_obj.id,
                        RoadmapTopic.order_index == order_idx,
                    )
                ).scalar_one_or_none()

                if existing_topic:
                    existing_topic.title = topic_title
                    topics_updated += 1
                else:
                    new_topic = RoadmapTopic(
                        phase_id=phase_obj.id,
                        order_index=order_idx,
                        title=topic_title,
                    )
                    db_session.add(new_topic)
                    topics_created += 1

        db_session.commit()
        return {
            "phases_created": phases_created,
            "phases_updated": phases_updated,
            "topics_created": topics_created,
            "topics_updated": topics_updated,
            "total_phases": len(CURATED_ROADMAP_PHASES),
            "total_topics": sum(len(p["topics"]) for p in CURATED_ROADMAP_PHASES),
        }
    except Exception as e:
        db_session.rollback()
        raise e
    finally:
        if own_session:
            db_session.close()


if __name__ == "__main__":
    print("Idempotently seeding curriculum roadmap phases and topics...")
    try:
        stats = seed_roadmap()
        print(f"Roadmap seed successful!")
        print(f"  Phases: {stats['phases_created']} created, {stats['phases_updated']} updated (total: {stats['total_phases']})")
        print(f"  Topics: {stats['topics_created']} created, {stats['topics_updated']} updated (total: {stats['total_topics']})")
    except Exception as err:
        print(f"Error during roadmap seeding: {err}", file=sys.stderr)
        sys.exit(1)
