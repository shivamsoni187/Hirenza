# Hirenza Frontend

The client-side interface for **Hirenza** — an AI-Powered Campus Placement & Career Intelligence Platform (*From Skills to Opportunities*). Built with **React 19**, **Vite**, and **Tailwind CSS**.

## Features

- **Semantic Resume Parser**: Upload resumes (PDF/DOCX) for instant NER skill extraction and ATS health scoring.
- **Skill Gap Diagnostics**: Real-time comparison between student resumes and live job descriptions with impact scoring.
- **Adaptive Learning Roadmap**: Phase-by-phase interactive curriculum tailored to close identified skill gaps.
- **Mock Interview Simulator**: Practice questions curated from past placement rounds with instant AI feedback.
- **Placement Cell Hub**: Comprehensive analytics, automated candidate rankings, and job drive management.

## Project Structure

```
frontend/
├── public/
│   └── logo.svg                 # Hirenza vector brandmark
│
├── src/
│   ├── assets/                  # Static media, icons, and illustrations
│   │
│   ├── components/              # Reusable UI primitives
│   │   ├── Navbar.jsx           # Global header with role switching
│   │   ├── Sidebar.jsx          # Dashboard navigation drawer
│   │   ├── Button.jsx           # Button with variants and loaders
│   │   └── ProtectedRoute.jsx   # Role-based route guard
│   │
│   ├── pages/                   # Application views
│   │   ├── Landing.jsx          # Public platform homepage
│   │   ├── Login.jsx            # Sign-in portal with quick demo accounts
│   │   ├── Register.jsx         # Multi-field student/TPO registration
│   │   ├── StudentDashboard.jsx # Student command center
│   │   ├── ResumeUpload.jsx     # Drag-and-drop resume parser
│   │   ├── PlacementDashboard.jsx # TPO placement overview
│   │   ├── JobManagement.jsx    # Campus recruitment drives
│   │   ├── CandidateRankings.jsx# AI semantic candidate leaderboards
│   │   ├── MatchResults.jsx     # 4-dimension fit & keywords report
│   │   ├── SkillGapAnalysis.jsx # Visual diagnostic bars and radar
│   │   ├── InterviewPrep.jsx    # AI interview question bank
│   │   ├── LearningRoadmap.jsx  # Milestone task tracker
│   │   └── NotFound.jsx         # 404 handler
│   │
│   ├── services/
│   │   └── api.js               # API service with mock fallbacks
│   │
│   ├── data/
│   │   └── mockData.js          # Fixtures for students, jobs & questions
│   │
│   ├── App.jsx                  # Client routes and layouts
│   ├── main.jsx                 # Application entry point
│   └── index.css                # Tailwind CSS & theme tokens
│
├── .env.example
├── .gitignore
├── index.html
├── package.json
└── vite.config.js
```

## Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
```

### 3. Run Development Server
```bash
npm run dev
```

The frontend will run at `http://localhost:5173`.
