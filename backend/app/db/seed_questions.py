from sqlalchemy.orm import Session
from app.modules.interviews.models import InterviewQuestion
from app.db.session import SessionLocal, Base, engine

INITIAL_QUESTIONS = [
    {
        "id": "q_1",
        "category": "Technical (FastAPI & Python)",
        "difficulty": "Medium",
        "question": "How does asynchronous request handling work in FastAPI using async/await, and when should you use background tasks versus Celery?",
        "model_answer": "FastAPI is built on Starlette and Pydantic, utilizing an Asynchronous Server Gateway Interface (ASGI) event loop. When a route is defined with `async def`, non-blocking I/O operations (like database calls with AsyncPG or external API fetches with HTTPX) yield control back to the event loop using `await`. BackgroundTasks are suitable for lightweight in-process tasks (like sending a confirmation email), while Celery or RabbitMQ should be used for heavy computation, distributed tasks, or jobs requiring persistent retry queues.",
        "tips": [
            "Mention Starlette and ASGI standard",
            "Explain non-blocking I/O vs CPU-bound limitations",
            "Highlight queue persistence with Celery/Redis",
        ],
        "rubric": {
            "categoryType": "technical",
            "keyConcepts": [
                "ASGI / Event Loop",
                "async / await (Non-blocking I/O)",
                "BackgroundTasks vs Celery",
                "Queue / Persistence (Redis/RabbitMQ)",
            ],
            "strengthsHint": "Clear grasp of ASGI event loop mechanics and when to isolate asynchronous background jobs.",
            "missingSuggestions": [
                "Highlight how CPU-bound tasks block the event loop without process pools.",
                "Mention connection pooling (e.g. AsyncPG) for high-concurrency database I/O.",
            ],
        },
    },
    {
        "id": "q_2",
        "category": "System Design",
        "difficulty": "Hard",
        "question": "Design a scalable resume parsing and candidate ranking pipeline that handles 50,000 applicant uploads in 1 hour.",
        "model_answer": "Use an asynchronous decoupled architecture: 1) Client uploads resume PDF directly to S3 via pre-signed URL. 2) S3 ObjectCreated event publishes to AWS SQS / Kafka queue. 3) Auto-scaling worker cluster pulls messages, executes OCR / PyPDF text extraction, extracts entities using an LLM / NER pipeline. 4) Extracted embeddings are indexed in Pinecone/Milvus, metadata saved in PostgreSQL. 5) Ranking worker calculates cosine similarity scores against job requirements and caches top 100 in Redis.",
        "tips": [
            "Avoid uploading files directly through API server",
            "Use pre-signed URLs to preserve web server bandwidth",
            "Use message queues (SQS/Kafka) for spike absorption",
        ],
        "rubric": {
            "categoryType": "system_design",
            "keyConcepts": [
                "Decoupled Pre-signed S3 Upload",
                "Message Queues (SQS / Kafka)",
                "Auto-scaling OCR/Worker Cluster",
                "Vector Indexing & Redis Caching",
            ],
            "strengthsHint": "Architected a decoupled, asynchronous ingestion pipeline resilient to burst traffic.",
            "missingSuggestions": [
                "Mention rate limiting and retry backoff strategies for downstream vector databases.",
                "Consider multi-region upload acceleration for distributed candidate batches.",
            ],
        },
    },
    {
        "id": "q_3",
        "category": "Behavioral (HR / Leadership)",
        "difficulty": "Medium",
        "question": "Describe a situation where a technical project fell behind schedule. How did you diagnose the bottleneck and deliver results?",
        "model_answer": "Use the STAR framework: Situation (final year project with 4 team members fell 2 weeks behind due to database schema thrashing), Task (needed to lock down API contracts and deliver MVP for placement showcase), Action (held a 2-hour sync, mapped endpoints with OpenAPI schemas, assigned parallel mock fixtures so frontend was unblocked while backend refactored), Result (delivered the MVP 3 days before the deadline with 100% test coverage on core auth and matching).",
        "tips": [
            "Structure clearly: Situation, Task, Action, Result",
            "Focus on proactive communication and measurable impact",
            "Don't blame team members; show leadership initiative",
        ],
        "rubric": {
            "categoryType": "behavioral",
            "keyConcepts": [
                "Situation (Context & Bottleneck)",
                "Task (Objective & Responsibility)",
                "Action (Proactive Steps & Communication)",
                "Result (Measurable Outcome & Delivery)",
            ],
            "strengthsHint": "Well-structured response displaying accountability, proactive communication, and clear execution.",
            "missingSuggestions": [
                "Quantify your final results with concrete metrics (e.g. days ahead of schedule, test coverage % achieved).",
                "Explain what process change was instituted to prevent recurrence in subsequent sprints.",
            ],
        },
    },
    {
        "id": "q_4",
        "category": "Frontend (React & Vite)",
        "difficulty": "Medium",
        "question": "Explain the React 19 / Modern React component lifecycle, Server Components, and how you optimize re-renders in complex dashboards.",
        "model_answer": "Modern React relies on declarative functional components with Hooks. Re-renders are optimized by: 1) Colocating state to avoid unnecessary tree re-evaluations, 2) Using memoization (`useMemo`, `useCallback`, `React.memo`) for expensive computations or reference equality on props, 3) Using transitions (`useTransition`) for non-blocking UI updates, 4) Code-splitting routes with `React.lazy` and Suspense boundaries.",
        "tips": [
            "Distinguish between state colocation and indiscriminate memoization",
            "Mention Suspense boundaries and lazy loading",
            "Discuss modern profiling tools in React DevTools",
        ],
        "rubric": {
            "categoryType": "frontend",
            "keyConcepts": [
                "Hooks & Component Model",
                "State Colocation & Tree Isolation",
                "Memoization (useMemo / useCallback)",
                "Code Splitting & Suspense / RSC",
            ],
            "strengthsHint": "Comprehensive understanding of React render cycles and practical performance optimizations.",
            "missingSuggestions": [
                "Distinguish between necessary memoization and premature optimization overhead.",
                "Mention profiling components using React DevTools Flamegraphs.",
            ],
        },
    },
]

def seed_questions(db: Session):
    for q_data in INITIAL_QUESTIONS:
        existing = db.query(InterviewQuestion).filter(InterviewQuestion.id == q_data["id"]).first()
        if not existing:
            q = InterviewQuestion(
                id=q_data["id"],
                category=q_data["category"],
                difficulty=q_data["difficulty"],
                question=q_data["question"],
                model_answer=q_data["model_answer"],
                tips=q_data["tips"],
                rubric=q_data.get("rubric"),
            )
            db.add(q)
    db.commit()

if __name__ == "__main__":
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_questions(db)
        print("Interview questions seeded successfully.")
    finally:
        db.close()
