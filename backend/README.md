# Placera Backend API

FastAPI backend application for **Placera** — an AI-powered placement preparation, semantic resume evaluation, and campus recruitment management platform.

---

## Directory & Package Architecture

The backend follows an industry-standard domain-driven, modular architecture designed for maintainability and scalability:

```
backend/
├── app/
│   ├── api/                     # API routing and versioning aggregation
│   │   ├── v1/
│   │   │   ├── endpoints/       # Backward-compatible endpoint routers
│   │   │   │   ├── analytics.py # Placement metrics and analytics
│   │   │   │   ├── auth.py      # Auth mock endpoints
│   │   │   │   ├── candidates.py# Candidate rankings
│   │   │   │   ├── jobs.py      # Job listings & campus drives
│   │   │   │   ├── matches.py   # Match report endpoints
│   │   │   │   └── students.py  # Student profiles & parsing endpoints
│   │   │   ├── api.py           # Legacy router bridge
│   │   │   └── router.py        # v1 router aggregator with health & readiness routes
│   │   └── router.py            # Top-level API router
│   ├── core/                    # Core configuration and cross-cutting utilities
│   │   ├── config.py            # Pydantic BaseSettings environment configuration
│   │   └── security.py          # Security, JWT, and hashing utilities placeholder
│   ├── db/                      # Database connectivity and ORM setup
│   │   ├── base.py              # DeclarativeBase class for SQLAlchemy 2.0 ORM models
│   │   └── session.py           # SQLAlchemy 2.0 engine, SessionLocal, and get_db dependency
│   ├── modules/                 # Modular domain packages (DDD)
│   │   ├── auth/                # Authentication & token verification domain
│   │   ├── users/               # User account management & profile domain
│   │   ├── resumes/             # Resume ingestion, parsing, and ATS evaluation domain
│   │   ├── student_progress/    # Skill gap analysis & readiness tracking domain
│   │   ├── jobs/                # Campus drives & job requisition domain
│   │   ├── applications/        # Job application tracking & lifecycle domain
│   │   ├── matching/            # AI semantic matching & vector indexing domain
│   │   └── interviews/          # AI interview question generation & preparation domain
│   └── main.py                  # FastAPI primary application & health/readiness endpoints
├── migrations/                  # Alembic database schema migrations
│   ├── versions/                # Generated version scripts
│   ├── env.py                   # Dynamic Alembic environment (reads settings.DATABASE_URL)
│   ├── script.py.mako           # Revision template
│   └── README.md                # Migration guide
├── tests/                       # Automated test suite (pytest)
│   ├── conftest.py              # TestClient fixtures and test configuration
│   └── test_health.py           # Health check and DB readiness test cases
├── alembic.ini                  # Alembic configuration (delegates URL to .env)
├── .env.example                 # Environment variable templates and defaults
├── .gitignore                   # Exclusions for virtualenvs, caches, logs, and secrets
├── main.py                      # Root launcher forwarding to app.main:app
├── requirements.txt             # Core Python package dependencies
└── README.md                    # Setup, execution, and architectural guide
```

---

## Setup & Running Locally

### 1. Isolated Virtual Environment Setup
Ensure you do not install dependencies globally. Create a local virtual environment:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

*(On Windows PowerShell, use `.venv\Scripts\Activate.ps1`)*

### 2. Install Dependencies
Install all required packages within the activated virtual environment:

```bash
pip install -r requirements.txt
```

### 3. Environment Variables Configuration
Copy the template configuration into your local `.env`:

```bash
cp .env.example .env
```

Configure your PostgreSQL database URL in `backend/.env` using the Psycopg 3 driver:
```ini
DATABASE_URL="postgresql+psycopg://placera_user:<your_password>@localhost:5432/placera_db"
```

### 4. Database Schema Migrations (Alembic)
Check current migration status:
```bash
alembic current
```

Generate a migration when models are modified:
```bash
alembic revision --autogenerate -m "migration_description"
```

Apply migrations:
```bash
alembic upgrade head
```

### 5. Run the Development Server
Start the Uvicorn ASGI server with automatic reload:

```bash
uvicorn app.main:app --reload --port 8000
```

*(Or via the root forwarder: `python main.py`)*

### 6. Verify Endpoints & Interactive Documentation
- **Service Liveness (Basic Health)**: [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health) (or alias `/health`)
- **Database Readiness (SELECT 1 Probe)**: [http://localhost:8000/api/v1/ready](http://localhost:8000/api/v1/ready) (or alias `/ready`, `/api/v1/health/db`)
- **Interactive Swagger UI**: [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs)
- **ReDoc Documentation**: [http://localhost:8000/api/v1/redoc](http://localhost:8000/api/v1/redoc)

---

## Running Automated Tests

Run the test suite using `pytest`:

```bash
pytest -v
```
