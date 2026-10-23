# Hirenza — AI-Powered Campus Placement & Career Intelligence Platform

Hirenza (*From Skills to Opportunities*) bridges the gap between student competencies, recruiter specifications, and university placement cell operations through deep semantic resume parsing, automated skill gap diagnostics, and algorithmic candidate ranking.

---

## 🗂️ Project Architecture

```text
Hirenza/
│
├── frontend/                       # React 19 + Vite + Tailwind CSS
│   ├── public/
│   │   └── logo.svg                # Hirenza brand vector icon
│   │
│   ├── src/
│   │   ├── assets/                 # Brand assets & photos
│   │   │
│   │   ├── components/             # Reusable UI primitives
│   │   │   ├── Navbar.jsx          # Header with Student/TPO toggle
│   │   │   ├── Sidebar.jsx         # Contextual dashboard navigation
│   │   │   ├── Button.jsx          # Multi-variant button component
│   │   │   └── ProtectedRoute.jsx  # Role-based route guard
│   │   │
│   │   ├── pages/                  # Application views
│   │   │   ├── Landing.jsx         # Public overview & interactive simulator
│   │   │   ├── Login.jsx           # Sign-in with 1-click demo accounts
│   │   │   ├── Register.jsx        # Account registration
│   │   │   ├── StudentDashboard.jsx# Student workspace & readiness score
│   │   │   ├── ResumeUpload.jsx    # Drag-and-drop resume NER parser
│   │   │   ├── PlacementDashboard.jsx # Placement cell operations command
│   │   │   ├── JobManagement.jsx   # Campus recruitment drives manager
│   │   │   ├── CandidateRankings.jsx # AI semantic candidate leaderboard
│   │   │   ├── MatchResults.jsx    # 4-dimension fit & keywords report
│   │   │   ├── SkillGapAnalysis.jsx# Gap matrix & impact diagnostics
│   │   │   ├── InterviewPrep.jsx   # AI interview simulator & question bank
│   │   │   ├── LearningRoadmap.jsx # Milestone task curriculum tracker
│   │   │   └── NotFound.jsx        # 404 handler
│   │   │
│   │   ├── services/               # Client-side API orchestration
│   │   │   └── api.js              # Fetch client with mock fallbacks
│   │   │
│   │   ├── data/                   # Realistic test fixtures
│   │   │   └── mockData.js
│   │   │
│   │   ├── App.jsx                 # Routes & layout wrappers
│   │   ├── main.jsx                # React root entry point
│   │   └── index.css               # Tailwind CSS v4 design tokens
│   │
│   ├── .env.example
│   ├── .gitignore
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── README.md
│
├── backend/                        # Independent FastAPI application
│   ├── app/
│   │   ├── api/v1/endpoints/       # Auth, Students, Jobs, Rankings, Analytics
│   │   ├── core/config.py          # Pydantic environment configuration
│   │   ├── models/                 # Database schema models
│   │   ├── schemas/                # Pydantic validation schemas
│   │   └── services/               # NER parsing & matching logic
│   ├── .env.example
│   ├── .gitignore
│   ├── main.py                     # FastAPI application entry point
│   ├── requirements.txt            # Python dependencies
│   └── README.md
│
└── README.md                       # Overall project documentation
```

---

## 🚀 Quick Start Guide

### Frontend (React + Vite + Tailwind CSS)

```bash
cd frontend
npm install
npm run dev
```
Runs at: **`http://localhost:5173`**

### Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
Runs at: **`http://localhost:8000`**  
Interactive Swagger Docs: **`http://localhost:8000/api/v1/docs`**

---

## 🧭 Application Routes

### Public Routes
| Route | Component | Description |
|---|---|---|
| `/` | `Landing.jsx` | Platform homepage with live match simulator |
| `/login` | `Login.jsx` | Authentication with 1-click student/TPO demo accounts |
| `/register` | `Register.jsx` | User account creation with department selection |

### Student Workspace (`/student/*`)
| Route | Component | Description |
|---|---|---|
| `/student/dashboard` | `StudentDashboard.jsx` | Readiness score gauge, job recommendations, activity |
| `/student/resume-upload` | `ResumeUpload.jsx` | Drag-and-drop resume parser, skill extraction & ATS score |
| `/student/skill-gap` | `SkillGapAnalysis.jsx` | Benchmark against target jobs with hiring impact indicators |
| `/student/roadmap` | `LearningRoadmap.jsx` | Interactive phase-by-phase learning plan with progress tracking |
| `/student/interview-prep` | `InterviewPrep.jsx` | AI interview simulator, model answers & scoring |
| `/student/match-results` | `MatchResults.jsx` | 4-dimension compatibility report & keyword breakdown |

### Placement Cell Operations (`/placement/*`)
| Route | Component | Description |
|---|---|---|
| `/placement/dashboard` | `PlacementDashboard.jsx` | Campus placement KPIs, branch CTC metrics & talent feed |
| `/placement/jobs` | `JobManagement.jsx` | Job drive postings, applicant counters & creation modal |
| `/placement/rankings` | `CandidateRankings.jsx` | Automated AI candidate ranking with filters & export |
| `/placement/match-results` | `MatchResults.jsx` | Recruiter detailed candidate suitability analysis |

---

## 🔑 Demo Credentials

To test without registering:
- **Student Demo**: `aarav.sharma@placera.edu` / `password123`
- **Placement Officer Demo**: `priya.nair@placera.edu` / `admin2026`
*(Buttons on `/login` and the Navbar allow switching roles in one click).*
# Hirenza
