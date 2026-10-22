"""Idempotent seed script for curated interview questions.

Populates initial interview questions from frontend mock data without creating duplicates.
Can be executed safely multiple times.
Usage:
    python -m app.db.seed_questions
"""

import sys
from typing import Any, Dict, List
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import models  # noqa: F401
from app.db.session import SessionLocal
from app.modules.interviews.models import InterviewQuestion

CURATED_QUESTIONS: List[Dict[str, Any]] = [
    {
        "category": "Technical (FastAPI & Python)",
        "difficulty": "Medium",
        "question": (
            "How does asynchronous request handling work in FastAPI using async/await, "
            "and when should you use background tasks versus Celery?"
        ),
        "model_answer": (
            "FastAPI is built on Starlette and Pydantic, utilizing an Asynchronous Server "
            "Gateway Interface (ASGI) event loop. When a route is defined with `async def`, "
            "non-blocking I/O operations (like database calls with AsyncPG or external API "
            "fetches with HTTPX) yield control back to the event loop using `await`. "
            "BackgroundTasks are suitable for lightweight in-process tasks (like sending a "
            "confirmation email), while Celery or RabbitMQ should be used for heavy computation, "
            "distributed tasks, or jobs requiring persistent retry queues."
        ),
        "tips": [
            "Mention Starlette and ASGI standard",
            "Explain non-blocking I/O vs CPU-bound limitations",
            "Highlight queue persistence with Celery/Redis",
        ],
        "evaluation_rubric": {
            "categoryType": "technical",
            "keyConcepts": [
                {"name": "ASGI / Event Loop", "weight": 25},
                {"name": "async / await (Non-blocking I/O)", "weight": 25},
                {"name": "BackgroundTasks vs Celery", "weight": 25},
                {"name": "Queue / Persistence (Redis/RabbitMQ)", "weight": 25},
            ],
            "strengthsHint": (
                "Clear grasp of ASGI event loop mechanics and when to isolate asynchronous background jobs."
            ),
            "missingSuggestions": [
                "Highlight how CPU-bound tasks block the event loop without process pools.",
                "Mention connection pooling (e.g. AsyncPG) for high-concurrency database I/O.",
            ],
        },
    },
    {
        "category": "System Design",
        "difficulty": "Hard",
        "question": (
            "Design a scalable resume parsing and candidate ranking pipeline that handles 50,000 applicant uploads in 1 hour."
        ),
        "model_answer": (
            "Use an asynchronous decoupled architecture: 1) Client uploads resume PDF directly to S3 via pre-signed URL. "
            "2) S3 ObjectCreated event publishes to AWS SQS / Kafka queue. 3) Auto-scaling worker cluster pulls messages, "
            "executes OCR / PyPDF text extraction, extracts entities using an LLM / NER pipeline. 4) Extracted embeddings "
            "are indexed in Pinecone/Milvus, metadata saved in PostgreSQL. 5) Ranking worker calculates cosine similarity "
            "scores against job requirements and caches top 100 in Redis."
        ),
        "tips": [
            "Avoid uploading files directly through API server",
            "Use pre-signed URLs to preserve web server bandwidth",
            "Use message queues (SQS/Kafka) for spike absorption",
        ],
        "evaluation_rubric": {
            "categoryType": "system_design",
            "keyConcepts": [
                {"name": "Decoupled Pre-signed S3 Upload", "weight": 25},
                {"name": "Message Queues (SQS / Kafka)", "weight": 25},
                {"name": "Auto-scaling OCR/Worker Cluster", "weight": 25},
                {"name": "Vector Indexing & Redis Caching", "weight": 25},
            ],
            "strengthsHint": "Architected a decoupled, asynchronous ingestion pipeline resilient to burst traffic.",
            "missingSuggestions": [
                "Mention rate limiting and retry backoff strategies for downstream vector databases.",
                "Consider multi-region upload acceleration for distributed candidate batches.",
            ],
        },
    },
    {
        "category": "Behavioral (HR / Leadership)",
        "difficulty": "Medium",
        "question": (
            "Describe a situation where a technical project fell behind schedule. "
            "How did you diagnose the bottleneck and deliver results?"
        ),
        "model_answer": (
            "Use the STAR framework: Situation (final year project with 4 team members fell 2 weeks behind due to database "
            "schema thrashing), Task (needed to lock down API contracts and deliver MVP for placement showcase), Action "
            "(held a 2-hour sync, mapped endpoints with OpenAPI schemas, assigned parallel mock fixtures so frontend was unblocked "
            "while backend refactored), Result (delivered the MVP 3 days before the deadline with 100% test coverage on core "
            "auth and matching)."
        ),
        "tips": [
            "Structure clearly: Situation, Task, Action, Result",
            "Focus on proactive communication and measurable impact",
            "Don't blame team members; show leadership initiative",
        ],
        "evaluation_rubric": {
            "categoryType": "behavioral",
            "keyConcepts": [
                {"name": "Situation (Context & Bottleneck)", "weight": 25},
                {"name": "Task (Objective & Responsibility)", "weight": 25},
                {"name": "Action (Decisive Resolution & Leadership)", "weight": 25},
                {"name": "Result (Measurable Outcome & Delivery)", "weight": 25},
            ],
            "strengthsHint": "Effective application of STAR method with clear leadership initiative.",
            "missingSuggestions": [
                "Quantify time savings and risk mitigations explicitly.",
                "Highlight retrospective learnings applied to subsequent sprints.",
            ],
        },
    },
    {
        "category": "Frontend (React & Vite)",
        "difficulty": "Medium",
        "question": (
            "Explain the React 19 / Modern React component lifecycle, Server Components, "
            "and how you optimize re-renders in complex dashboards."
        ),
        "model_answer": (
            "Modern React relies on declarative functional components with Hooks. Re-renders are optimized by: "
            "1) Colocating state to avoid unnecessary tree re-evaluations, 2) Using memoization (`useMemo`, `useCallback`, "
            "`React.memo`) for expensive computations or reference equality on props, 3) Using transitions (`useTransition`) "
            "for non-blocking UI updates, 4) Code-splitting routes with `React.lazy` and Suspense boundaries."
        ),
        "tips": [
            "Distinguish between state colocation and indiscriminate memoization",
            "Mention Suspense boundaries and lazy loading",
            "Discuss modern profiling tools in React DevTools",
        ],
        "evaluation_rubric": {
            "categoryType": "frontend",
            "keyConcepts": [
                {"name": "Declarative Hooks & Component Lifecycle", "weight": 25},
                {"name": "State Colocation vs Memoization", "weight": 25},
                {"name": "Non-blocking Concurrent Transitions", "weight": 25},
                {"name": "Code-splitting & Suspense Boundaries", "weight": 25},
            ],
            "strengthsHint": "Demonstrated deep understanding of modern React performance profiling.",
            "missingSuggestions": [
                "Differentiate compiler-level optimizations from manual memoization.",
                "Explain when virtualized lists (react-window) are required for massive tabular feeds.",
            ],
        },
    },
]


def seed_interview_questions(db: Session) -> Dict[str, int]:
    """Idempotently seeds the 4 core interview questions if not already present."""
    inserted = 0
    skipped = 0

    for item in CURATED_QUESTIONS:
        existing = db.execute(
            select(InterviewQuestion).where(
                InterviewQuestion.question == item["question"]
            )
        ).scalar_one_or_none()

        if existing is None:
            question = InterviewQuestion(
                category=item["category"],
                difficulty=item["difficulty"],
                question=item["question"],
                model_answer=item["model_answer"],
                tips=item["tips"],
                evaluation_rubric=item["evaluation_rubric"],
            )
            db.add(question)
            inserted += 1
        else:
            skipped += 1

    db.commit()
    return {"inserted": inserted, "skipped": skipped, "total": len(CURATED_QUESTIONS)}


# Backward-compatible alias
seed_questions = seed_interview_questions


if __name__ == "__main__":
    if SessionLocal is None:
        print("Error: DATABASE_URL not configured. Ensure backend/.env exists.")
        sys.exit(1)
    with SessionLocal() as session:
        result = seed_interview_questions(session)
        print(f"Seed complete: {result['inserted']} inserted, {result['skipped']} skipped.")
