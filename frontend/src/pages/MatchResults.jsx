import { useState, useEffect, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
  Briefcase,
  Share2,
  ArrowRight,
  TrendingUp,
  Layers,
  GraduationCap,
  Check,
  AlertCircle,
  ChevronRight,
  Info,
  ShieldCheck,
  BadgeCheck,
} from "lucide-react";
import Button from "../components/Button";
import { mockJobs } from "../data/mockData";
import { api, isPlacementRole } from "../services/api";

export function MatchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedJobId = searchParams.get("job") || "job_01";
  const [report, setReport] = useState(null);
  const [copied, setCopied] = useState(false);

  // Fetch match report when selected job changes
  useEffect(() => {
    let isMounted = true;
    async function loadReport() {
      try {
        const data = await api.matching.getMatchReport(selectedJobId);
        if (isMounted) {
          setReport(data);
        }
      } catch (err) {
        console.error("Failed to fetch match report:", err);
      }
    }
    loadReport();
    return () => {
      isMounted = false;
    };
  }, [selectedJobId]);

  const handleJobChange = (newJobId) => {
    setSearchParams({ job: newJobId });
  };

  const handleShareReport = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  const currentJob = mockJobs.find((j) => j.id === selectedJobId) || mockJobs[0];
  const user = api.auth.getCurrentUser();
  const currentRole = api.auth.getRole() || "student";

  // SECTION D: Dimension metrics breakdown with official weights (Total: 100%)
  const breakdown = useMemo(() => {
    return {
      skillsMatch: report?.breakdown?.skillsMatch ?? 95,
      experienceFit: report?.breakdown?.experienceFit ?? 92,
      educationCgpa: report?.breakdown?.educationCgpa ?? 96,
      cultureAlignment: report?.breakdown?.cultureAlignment ?? 90,
    };
  }, [report]);

  // SECTION C & 7: Exact Mathematical Weighted Calculation
  // Overall score = (CoreSkills*0.40 + Experience*0.30 + Academic*0.15 + Culture*0.15) / 1.0
  const calculationDetails = useMemo(() => {
    const skillsWeighted = breakdown.skillsMatch * 0.4;
    const expWeighted = breakdown.experienceFit * 0.3;
    const acadWeighted = breakdown.educationCgpa * 0.15;
    const cultWeighted = breakdown.cultureAlignment * 0.15;
    const exactSum = skillsWeighted + expWeighted + acadWeighted + cultWeighted;
    const formattedScore = exactSum.toFixed(1);
    const roundedInt = Math.round(exactSum);

    return {
      exactSum,
      formattedScore,
      roundedInt,
      skillsWeighted: skillsWeighted.toFixed(1),
      expWeighted: expWeighted.toFixed(1),
      acadWeighted: acadWeighted.toFixed(1),
      cultWeighted: cultWeighted.toFixed(1),
    };
  }, [breakdown]);

  // SECTION B: Compatibility status based on transparent thresholds
  const verdict = useMemo(() => {
    const scoreVal = calculationDetails.exactSum;
    if (scoreVal >= 90) {
      return {
        label: "Strong Match",
        badge: "Highly Recommended",
        subtitle: "Exceeds 90% benchmark threshold",
        desc: "Candidate exceeds recruiter threshold for immediate technical interview invitation.",
        colorClass: "text-[#FBB72E]",
        bgBadge: "bg-[#FBB72E]/15 text-[#FBB72E] border-[#FBB72E]/30",
      };
    }
    if (scoreVal >= 80) {
      return {
        label: "Good Match",
        badge: "Competitive Fit",
        subtitle: "Meets primary eligibility criteria",
        desc: "Candidate fulfills all core qualifications with targeted ramp-up suggested.",
        colorClass: "text-emerald-400",
        bgBadge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
      };
    }
    if (scoreVal >= 70) {
      return {
        label: "Partial Match",
        badge: "Candidate in Review",
        subtitle: "Meets baseline prerequisites",
        desc: "Foundational match established; bridging key competencies will elevate candidate rank.",
        colorClass: "text-amber-400",
        bgBadge: "bg-amber-500/15 text-amber-400 border-amber-500/30",
      };
    }
    return {
      label: "Needs Improvement",
      badge: "Upskilling Recommended",
      subtitle: "Critical gaps identified",
      desc: "Additional coursework and portfolio projects recommended prior to drive interview.",
      colorClass: "text-rose-400",
      bgBadge: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    };
  }, [calculationDetails]);

  // SECTION E: Matched Skills with Resume/Project Evidence & Relevance
  const matchedSkills = useMemo(() => {
    if (report?.matchingKeywords && report.matchingKeywords.length > 0) {
      return report.matchingKeywords.map((skillName) => ({
        name: skillName,
        status: "Matched",
        evidence: "Verified via student uploaded resume",
        relevance: "Direct Requirement for Target Role",
      }));
    }
    return [
      {
        name: "React 18+",
        status: "Matched",
        evidence: "Resume • Capstone Enterprise Cloud Dashboard project",
        relevance: "Primary Frontend Architecture",
      },
      {
        name: "FastAPI",
        status: "Matched",
        evidence: "Git Repository • Async REST APIs with Starlette & Pydantic",
        relevance: "Core Microservices Backend",
      },
      {
        name: "Python",
        status: "Matched",
        evidence: "Academic Coursework & Production Backend Services",
        relevance: "Primary Programming Language",
      },
      {
        name: "PostgreSQL",
        status: "Matched",
        evidence: "Resume • Schema Indexing & Relational Query Tuning",
        relevance: "Primary Database Layer",
      },
      {
        name: "Docker",
        status: "Partial Match",
        evidence: "Multi-stage Dockerfile builds documented in resume",
        relevance: "Containerization & Isolation",
      },
      {
        name: "REST APIs",
        status: "Matched",
        evidence: "OpenAPI Specifications & Endpoints in Capstone",
        relevance: "Service Communication",
      },
      {
        name: "Git & GitHub",
        status: "Matched",
        evidence: "Active Version Control Workflow & Branching Conventions",
        relevance: "Team Collaboration & CI/CD",
      },
      {
        name: "Tailwind CSS",
        status: "Matched",
        evidence: "Design System & Responsive Component Library",
        relevance: "UI Styling & Polish",
      },
      {
        name: "Data Structures",
        status: "Matched",
        evidence: "Academic Excellence • Top 5% in Algorithm Benchmarks",
        relevance: "Core Problem Solving",
      },
    ];
  }, [report]);

  // SECTION F: Missing Skills & Growth Areas with Priorities & Actions
  const growthSkills = useMemo(() => {
    if (report?.missingKeywords && report.missingKeywords.length > 0) {
      return report.missingKeywords.map((skillName, idx) => ({
        name: skillName,
        type: "Required Missing Skill",
        priority: idx === 0 ? "High" : idx === 1 ? "Medium" : "Low",
        importance: `Required competency for target role: focus on fundamentals and hands-on exercises in ${skillName}.`,
        action: `Practice questions and explore learning roadmap module for ${skillName}.`,
        roadmapTarget: "/student/roadmap",
      }));
    }
    return [
      {
        name: "Kubernetes (K8s)",
        type: "Required Missing Skill",
        priority: "High",
        importance: "Production cluster orchestration, pod scaling, and self-healing deployments for enterprise workloads.",
        action: "Follow Learning Roadmap Phase 1: Docker Compose to K8s Pod Migration.",
        roadmapTarget: "/student/roadmap",
      },
      {
        name: "AWS Lambda & Serverless",
        type: "Bonus / Secondary Competency",
        priority: "Medium",
        importance: "Event-driven microservice triggers and scalable cloud task execution without server management.",
        action: "Review AWS Serverless Microservices lab on Hirenza study schedule.",
        roadmapTarget: "/student/roadmap",
      },
      {
        name: "GraphQL Federation",
        type: "Bonus / Optional Competency",
        priority: "Low",
        importance: "Declarative API query layer unifying distributed microservices for complex client payloads.",
        action: "Optional exploratory module; lower priority than container orchestration.",
        roadmapTarget: "/student/roadmap",
      },
    ];
  }, [report]);

  // SECTION G: Credentials & Certifications (Structured Verification Table)
  const credentialsData = useMemo(() => {
    return [
      {
        id: "cred_01",
        name: "Meta Front-End Developer Professional Certificate",
        issuer: "Meta / Coursera",
        issueDate: "May 2025",
        credentialId: "META-FE-9014-CERT",
        status: "Verified",
        relatedSkill: "React & Modern UI Architecture",
        verificationNote: "Verified via Student Portfolio & Coursera Credential Registry",
      },
      {
        id: "cred_02",
        name: "AWS Certified Cloud Practitioner",
        issuer: "Amazon Web Services (AWS)",
        issueDate: "Aug 2025",
        credentialId: "AWS-CCP-2025-8842",
        status: "Verified",
        relatedSkill: "Cloud Architecture & Security",
        verificationNote: "Verified via College Placement Cell Credential Verification",
      },
      {
        id: "cred_03",
        name: "Deep Learning & Python Microservices Specialization",
        issuer: "DeepLearning.AI",
        issueDate: "Nov 2025",
        credentialId: "DLAI-PY-7721",
        status: "Self-reported",
        relatedSkill: "FastAPI Microservices & AI Pipelines",
        verificationNote: "Student-submitted credential; pending registrar audit",
      },
      {
        id: "cred_04",
        name: "Certified Kubernetes Administrator (CKA)",
        issuer: "Cloud Native Computing Foundation (CNCF)",
        issueDate: "In Progress (Exp. Dec 2026)",
        credentialId: "CKA-PEND-4402",
        status: "Pending Verification",
        relatedSkill: "Kubernetes Cluster Management",
        verificationNote: "Active module on student Learning Roadmap; exam scheduled",
      },
    ];
  }, []);

  // SECTION I: Detailed Job Requirements Comparison Matrix
  const requirementsComparison = useMemo(() => {
    return [
      {
        requirement: "Frontend Architecture (React 18+ / SPA)",
        requiredLevel: "Advanced",
        candidateLevel: "Proficient (95%)",
        status: "Matched",
        evidence: "Resume Capstone Project: Enterprise Cloud Dashboard UI",
        verified: true,
      },
      {
        requirement: "Backend Microservices (Python & FastAPI)",
        requiredLevel: "Proficient",
        candidateLevel: "Proficient (90%)",
        status: "Matched",
        evidence: "Git repository: Asynchronous REST APIs with AsyncPG",
        verified: true,
      },
      {
        requirement: "Relational Database Design (PostgreSQL / SQL)",
        requiredLevel: "Proficient",
        candidateLevel: "Proficient (88%)",
        status: "Matched",
        evidence: "Resume: Database indexing, schema modeling & SQL optimization",
        verified: true,
      },
      {
        requirement: "Containerization & Isolation (Docker)",
        requiredLevel: "Proficient",
        candidateLevel: "Intermediate (65%)",
        status: "Partial",
        evidence: "Multi-stage Dockerfile builds documented in resume; Orchestration in progress",
        verified: true,
      },
      {
        requirement: "System Design & Distributed Caching",
        requiredLevel: "Intermediate",
        candidateLevel: "Foundational (50%)",
        status: "Partial",
        evidence: "Academic coursework completed; active in Learning Roadmap Phase 3",
        verified: false,
      },
      {
        requirement: "Cloud Infrastructure (AWS / Kubernetes)",
        requiredLevel: "Bonus / Secondary",
        candidateLevel: "Not Yet Evident",
        status: "Skill Gap",
        evidence: "Not documented in resume; added as priority target on Roadmap",
        verified: false,
      },
    ];
  }, []);

  return (
    // SECTION 5: Fluid content container expanding up to 1536px to fix excessive desktop whitespace
    <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
      
      {/* SECTION A — PAGE HEADER */}
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#011940] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link
            to={isPlacementRole(currentRole) ? "/placement/dashboard" : "/student/dashboard"}
            className="hover:text-[#011940] transition-colors"
          >
            {isPlacementRole(currentRole) ? "Placement Portal" : "Student Portal"}
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-[#011940]">Job Match Report</span>
        </nav>

        {/* Title & Controls Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold">
              <Target className="w-3.5 h-3.5 text-[#FBB72E]" />
              <span>JOB MATCH ANALYSIS</span>
              <span className="w-1 h-1 rounded-full bg-[#FBB72E]" />
              <span className="text-[#64748B] font-normal">Resume-to-Job Compatibility</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940] tracking-tight">
              Job Match & Compatibility Report
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] max-w-3xl leading-relaxed">
              Deep vector comparison between candidate profile and target job specifications.
            </p>
          </div>

          {/* Action Controls: Change Job Selector, Share, View All Openings */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
            {/* Functional Job Selector */}
            <div className="w-full sm:w-auto relative flex items-center bg-white border border-[#E2E8F0] shadow-xs rounded-xl px-3 py-2">
              <Briefcase className="w-4 h-4 text-[#011940] shrink-0 mr-2" />
              <select
                id="job-selector"
                aria-label="Select Target Job Drive"
                value={selectedJobId}
                onChange={(e) => handleJobChange(e.target.value)}
                className="w-full sm:w-56 md:w-64 bg-transparent text-xs sm:text-sm text-[#181818] font-semibold focus:outline-hidden cursor-pointer truncate"
              >
                {mockJobs.map((j) => (
                  <option key={j.id} value={j.id} className="text-[#181818]">
                    {j.company} — {j.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              {/* Share Report Button */}
              <button
                type="button"
                onClick={handleShareReport}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E2E8F0] text-[#181818] hover:bg-slate-50 transition-colors shadow-xs cursor-pointer shrink-0"
                title="Copy Report URL"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="text-emerald-700 font-bold">Link Copied!</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5 text-[#64748B]" />
                    <span className="hidden xs:inline">Share</span>
                  </>
                )}
              </button>

              {/* View All Job Openings */}
              <Link to="/placement/jobs" className="shrink-0">
                <Button variant="secondary" size="sm">
                  View All Job Openings
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION B — JOB & CANDIDATE OVERVIEW + SECTION C — OVERALL MATCH SCORE + SECTION D — FOUR MATCH SCORE CARDS */}
      <div className="rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] p-6 sm:p-8 space-y-6 sm:space-y-8 shadow-xl relative overflow-hidden">
        
        {/* Subtle Decorative Ambient Glows */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FBB72E]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#072658]/35 rounded-full blur-3xl pointer-events-none" />

        {/* SECTION B & C: Company, Candidate & Overall Match Row */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#0f2d5c]">
          
          {/* Company & Candidate Details */}
          <div className="flex items-start sm:items-center gap-4">
            <img
              src={currentJob.logo}
              alt={currentJob.company}
              className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover ring-2 ring-[#0f2d5c] bg-white shrink-0 shadow-md"
            />
            <div className="min-w-0 space-y-0.5">
              <span className="text-xs font-bold text-[#FBB72E] tracking-wide block">
                {currentJob.company}
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug truncate">
                {currentJob.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                <span>Candidate: <strong className="text-white font-medium">{report?.candidateName || user?.name || "Aarav Sharma"}</strong></span>
                <span className="text-slate-500">•</span>
                <span>CGPA <strong className="text-white font-medium">{user?.cgpa || "8.92"}</strong></span>
                {currentJob.location && (
                  <>
                    <span className="text-slate-500">•</span>
                    <span className="text-slate-300">{currentJob.location}</span>
                  </>
                )}
                <span className="text-slate-500">•</span>
                <span className="px-2 py-0.2 rounded-md bg-[#00102b] text-slate-300 border border-[#0f2d5c]">
                  {currentJob.type || "Full-Time"}
                </span>
              </div>
            </div>
          </div>

          {/* SECTION C: Overall Match Score Display Box */}
          <div className="flex items-center gap-4 bg-[#00102b] p-4 rounded-2xl border border-[#0f2d5c] shrink-0 self-start sm:self-auto">
            <div className="text-center px-1">
              <span className="text-xs text-slate-400 font-semibold block">Overall Match</span>
              <span className="text-2xl sm:text-3xl font-black text-[#FBB72E] leading-tight">
                {calculationDetails.formattedScore}%
              </span>
            </div>
            <div className="h-8 w-px bg-[#0f2d5c]" />
            <div className="text-left text-xs space-y-0.5">
              <span className={`${verdict.colorClass} font-bold flex items-center gap-1`}>
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                {verdict.label}
              </span>
              <span className="text-slate-300 block">{verdict.subtitle}</span>
              <span className="text-[10px] text-slate-400 block font-mono">
                Weighted Index ({calculationDetails.roundedInt}%)
              </span>
            </div>
          </div>
        </div>

        {/* SECTION D: FOUR MATCH SCORE CARDS (Desktop: 4 in row, Tablet: 2 cols, Mobile: 1 col) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 relative z-10">
          
          {/* Card 1: Core Skills Match (40%) */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                <span>Core Skills Match</span>
                <span className="text-[10px] text-slate-400 font-mono">Weight 40%</span>
              </div>
              <span className="text-xl font-bold text-[#FBB72E] mt-1 block">
                {breakdown.skillsMatch}%
              </span>
            </div>
            <div>
              <div className="w-full bg-[#011940] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#FBB72E] h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${breakdown.skillsMatch}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1.5 block">
                9 of 10 core competencies verified ({calculationDetails.skillsWeighted}% contribution)
              </span>
            </div>
          </div>

          {/* Card 2: Experience & Projects (30%) */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                <span>Experience & Projects</span>
                <span className="text-[10px] text-slate-400 font-mono">Weight 30%</span>
              </div>
              <span className="text-xl font-bold text-[#FBB72E] mt-1 block">
                {breakdown.experienceFit}%
              </span>
            </div>
            <div>
              <div className="w-full bg-[#011940] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#FBB72E] h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${breakdown.experienceFit}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1.5 block">
                2 verified production projects ({calculationDetails.expWeighted}% contribution)
              </span>
            </div>
          </div>

          {/* Card 3: Academic Eligibility (15%) */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                <span>Academic Eligibility</span>
                <span className="text-[10px] text-slate-400 font-mono">Weight 15%</span>
              </div>
              <span className="text-xl font-bold text-[#FBB72E] mt-1 block">
                {breakdown.educationCgpa}%
              </span>
            </div>
            <div>
              <div className="w-full bg-[#011940] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#FBB72E] h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${breakdown.educationCgpa}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1.5 block">
                CGPA 8.92 exceeds 7.5 cut-off ({calculationDetails.acadWeighted}% contribution)
              </span>
            </div>
          </div>

          {/* Card 4: Culture & Readiness (15%) */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-2">
            <div>
              <div className="flex items-center justify-between text-[11px] text-slate-300 font-medium">
                <span>Culture & Readiness</span>
                <span className="text-[10px] text-slate-400 font-mono">Weight 15%</span>
              </div>
              <span className="text-xl font-bold text-[#FBB72E] mt-1 block">
                {breakdown.cultureAlignment}%
              </span>
            </div>
            <div>
              <div className="w-full bg-[#011940] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#FBB72E] h-1.5 rounded-full transition-all duration-500"
                  style={{ width: `${breakdown.cultureAlignment}%` }}
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1.5 block">
                Strong team readiness ({calculationDetails.cultWeighted}% contribution)
              </span>
            </div>
          </div>

        </div>

        {/* Embedded Summary Note inside Midnight Navy Showcase */}
        <div className="p-5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] space-y-2 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#FBB72E] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#FBB72E]" /> AI EVALUATOR SUMMARY
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#011940] text-slate-300 border border-[#0f2d5c]">
              Simulated Analysis • Hirenza Demo Model
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {report?.aiAnalysis ||
              "Aarav demonstrates an exceptional match (93.5% weighted fit) for NexusCloud's SDE-1 profile. Demonstrated experience with FastAPI microservices, PostgreSQL indexing, and modern React directly fulfills core requirements. Minor gaps in Kubernetes and AWS serverless can be addressed during pre-onboarding study."}
          </p>
        </div>

      </div>

      {/* SECTION E & F — KEYWORDS & COMPETENCIES COMPARISON GRID (Balanced 2 Columns on Desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* SECTION E: Matched Skills & Keywords Card */}
        <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#011940] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Matched Skills & Keywords ({matchedSkills.length})</span>
              </h3>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                Validated
              </span>
            </div>

            <p className="text-xs text-[#64748B] leading-relaxed">
              These competencies from your verified profile directly fulfill core requirements in the job description.
            </p>

            {/* Matched Skills Chips */}
            <div className="flex flex-wrap gap-2">
              {matchedSkills.map((kw, i) => (
                <span
                  key={i}
                  title={`${kw.relevance} • ${kw.evidence}`}
                  className="text-xs px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{kw.name}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E2E8F0] flex items-center gap-2 text-[11px] text-[#64748B]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>Credentials confirmed via resume parsing and verified project repository.</span>
          </div>
        </div>

        {/* SECTION F: Missing / Bonus Competencies Card */}
        <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#011940] flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>Missing / Bonus Competencies ({growthSkills.length})</span>
              </h3>
              <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 font-semibold">
                Actionable Gaps
              </span>
            </div>

            <p className="text-xs text-[#64748B] leading-relaxed">
              Secondary or optional qualifications. Addressing these competencies will accelerate your interview ramp-up.
            </p>

            {/* Missing Skills Chips */}
            <div className="flex flex-wrap gap-2">
              {growthSkills.map((gap, i) => (
                <span
                  key={i}
                  title={`${gap.priority} Priority: ${gap.importance}`}
                  className="text-xs px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-center gap-1.5 shadow-xs"
                >
                  <XCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span>{gap.name}</span>
                  <span className="text-[9px] px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-800 font-bold ml-0.5">
                    {gap.priority}
                  </span>
                </span>
              ))}
            </div>
          </div>

          {/* Tip Banner (Preserved from Screenshot) */}
          <p className="text-[11px] text-[#64748B] leading-normal pt-2 border-t border-[#E2E8F0]">
            Tip: These skills are listed as bonus qualifications. Addressing them on your roadmap can push your match score to 98%.
          </p>
        </div>

      </div>

      {/* SECTION G — CREDENTIALS & CERTIFICATIONS (Structured Table & Cards) */}
      <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
          <div>
            <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
              <BadgeCheck className="w-4 h-4 text-[#FBB72E]" />
              <span>Credentials & Certifications</span>
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Verified certifications, self-reported credentials, and registered training milestones.
            </p>
          </div>
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-mono">
            Simulated Student Records • Demo Mode
          </span>
        </div>

        {/* Structured Credentials Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {credentialsData.map((cred) => (
            <div
              key={cred.id}
              className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-2 flex flex-col justify-between hover:border-[#CBD5E1] transition-all"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-sm font-bold text-[#181818] leading-snug">
                    {cred.name}
                  </h4>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 border ${
                      cred.status === "Verified"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : cred.status === "Self-reported"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-slate-100 text-slate-600 border-slate-300"
                    }`}
                  >
                    {cred.status}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-0.5 font-medium">
                  {cred.issuer} • <span className="text-slate-500">{cred.issueDate}</span>
                </p>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0]/80 text-[11px] text-[#64748B] space-y-1">
                <div className="flex items-center justify-between">
                  <span>Target Competency:</span>
                  <span className="font-semibold text-[#011940]">{cred.relatedSkill}</span>
                </div>
                <div className="flex items-center justify-between text-slate-500 font-mono text-[10px]">
                  <span>Credential ID:</span>
                  <span>{cred.credentialId}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION H — MATCH EXPLANATION / RECRUITER SUMMARY */}
      <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
          <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#FBB72E]" />
            <span>Profile Compatibility Insights & Summary</span>
          </h3>
          <span className="text-[10px] px-2.5 py-0.5 rounded-md bg-[#011940]/10 text-[#011940] font-bold">
            Demo Analysis • Hirenza Placement Vault
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Strength Highlight */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Core Strengths & Alignment</span>
            </div>
            <p className="text-emerald-950 leading-relaxed">
              Exceptional alignment across modern React UI architecture and asynchronous FastAPI microservices. Direct match with 90% of primary sprint requirements.
            </p>
          </div>

          {/* Project & Academic Fit */}
          <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-blue-800">
              <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
              <span>Academic & Project Evidence</span>
            </div>
            <p className="text-blue-950 leading-relaxed">
              CGPA 8.92 significantly exceeds the 7.5 cut-off. Verified capstone projects validate production database indexing and containerized deployment fundamentals.
            </p>
          </div>

          {/* Actionable Upskill Recommendation */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-800">
              <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
              <span>Recommended Next Steps</span>
            </div>
            <p className="text-amber-950 leading-relaxed">
              Prioritize Kubernetes cluster orchestration in Roadmap Phase 1 and rehearse asynchronous FastAPI interview drills to maximize placement interview scoring.
            </p>
          </div>
        </div>
      </div>

      {/* SECTION I — JOB REQUIREMENTS VS CANDIDATE PROFILE (Side-by-Side Matrix) */}
      <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#FBB72E]" />
              <span>Job Requirements vs Candidate Profile</span>
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Side-by-side audit of verified resume evidence against target recruiter requisitions.
            </p>
          </div>
          <span className="text-xs text-slate-500 font-mono">
            {currentJob.company} • {currentJob.title}
          </span>
        </div>

        {/* Responsive Table for Desktop & Tablet */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E2E8F0] text-[#64748B] bg-[#F5F7FB]">
                <th className="py-2.5 px-3 font-semibold">Job Requirement</th>
                <th className="py-2.5 px-3 font-semibold">Required Level</th>
                <th className="py-2.5 px-3 font-semibold">Candidate Level</th>
                <th className="py-2.5 px-3 font-semibold">Match Status</th>
                <th className="py-2.5 px-3 font-semibold">Supporting Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[#181818]">
              {requirementsComparison.map((item, idx) => (
                <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-bold text-[#011940]">{item.requirement}</td>
                  <td className="py-3 px-3 text-[#64748B]">{item.requiredLevel}</td>
                  <td className="py-3 px-3 font-semibold">{item.candidateLevel}</td>
                  <td className="py-3 px-3">
                    {item.status === "Matched" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                        <Check className="w-3 h-3" /> Matched
                      </span>
                    )}
                    {item.status === "Partial" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 font-bold text-[10px] border border-amber-200">
                        <AlertCircle className="w-3 h-3" /> Partial
                      </span>
                    )}
                    {item.status === "Skill Gap" && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-[10px] border border-rose-200">
                        <XCircle className="w-3.5 h-3.5" /> Skill Gap
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-[#64748B]">
                    <div className="flex items-center gap-1.5">
                      {item.verified ? (
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <Info className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span>{item.evidence}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* SECTION J — RECOMMENDED ACTIONS (3 Action Cards Linking to Supported Routes) */}
      <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-bold text-[#011940]">
            Recommended Preparation Actions for {currentJob.company}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Turn your match score into a successful placement interview with targeted preparation tools.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Action 1: View Skill Gaps */}
          <Link
            to="/student/skill-gap"
            className="group p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all flex flex-col justify-between space-y-3 cursor-pointer"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#011940] px-2 py-0.5 rounded-md bg-[#011940]/10 inline-block mb-2">
                Skill Diagnostics
              </span>
              <h4 className="text-sm font-bold text-[#181818] group-hover:text-[#011940] flex items-center gap-1">
                <span>View Skill Gaps</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Prioritize missing competencies and view target benchmarks for this drive.
              </p>
            </div>
            <span className="text-xs font-bold text-[#011940] flex items-center gap-1">
              Open Diagnostic Matrix &rarr;
            </span>
          </Link>

          {/* Action 2: Prepare for Interview */}
          <Link
            to="/student/interview-prep"
            className="group p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all flex flex-col justify-between space-y-3 cursor-pointer"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#011940] px-2 py-0.5 rounded-md bg-[#011940]/10 inline-block mb-2">
                Interview Prep
              </span>
              <h4 className="text-sm font-bold text-[#181818] group-hover:text-[#011940] flex items-center gap-1">
                <span>Prepare for Interview</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Rehearse technical and system design questions tailored for {currentJob.title}.
              </p>
            </div>
            <span className="text-xs font-bold text-[#011940] flex items-center gap-1">
              Start Simulator &rarr;
            </span>
          </Link>

          {/* Action 3: Adaptive Learning Roadmap */}
          <Link
            to="/student/roadmap"
            className="group p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all flex flex-col justify-between space-y-3 cursor-pointer"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#011940] px-2 py-0.5 rounded-md bg-[#011940]/10 inline-block mb-2">
                Learning Roadmap
              </span>
              <h4 className="text-sm font-bold text-[#181818] group-hover:text-[#011940] flex items-center gap-1">
                <span>Adaptive Learning Path</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Follow phase-by-phase topics to close critical gaps before drive deadlines.
              </p>
            </div>
            <span className="text-xs font-bold text-[#011940] flex items-center gap-1">
              Open Roadmap &rarr;
            </span>
          </Link>

        </div>
      </div>

    </div>
  );
}

export default MatchResults;
