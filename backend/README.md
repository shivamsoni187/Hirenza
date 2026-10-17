# Placera Backend API

The backend server for **Placera** — an independent **FastAPI** application for semantic resume parsing, candidate scoring, and placement drive management.

## Architecture

```
backend/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── endpoints/
│   │       │   ├── auth.py         # Login & JWT authentication
│   │       │   ├── students.py     # Student profiles & resume parsing
│   │       │   ├── jobs.py         # Campus job drives & openings
│   │       │   ├── candidates.py   # AI candidate ranking algorithms
│   │       │   ├── matches.py      # Detailed semantic match reports
│   │       │   └── analytics.py    # Placement rates & CTC stats
│   │       └── api.py              # Router aggregator
│   ├── core/
│   │   └── config.py               # Pydantic environment configuration
│   ├── models/                     # Database models
│   ├── schemas/                    # Pydantic request/response schemas
│   └── services/                   # Business logic (NER, Vector search)
├── .env.example
├── .gitignore
├── main.py                         # Application entry point
├── requirements.txt
└── README.md
```

## Setup & Running Locally

### 1. Create a Python Virtual Environment
```bash
python3 -m venv .venv
source .venv/bin/activate
```

### 2. Install Requirements
```bash
pip install -r requirements.txt
```

### 3. Environment Variables
```bash
cp .env.example .env
```

### 4. Start the FastAPI Server
```bash
uvicorn main:app --reload --port 8000
```

- **Interactive Swagger Docs**: `http://localhost:8000/api/v1/docs`
- **ReDoc Documentation**: `http://localhost:8000/api/v1/redoc`
- **Health Check**: `http://localhost:8000/health`
