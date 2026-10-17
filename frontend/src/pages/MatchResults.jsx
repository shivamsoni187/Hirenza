import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
  Briefcase,
  Download,
  Share2,
  ArrowRight,
  TrendingUp,
  Award,
  Layers,
  GraduationCap,
  Users,
  Check,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import Button from "../components/Button";
import { mockJobs } from "../data/mockData";
import { api } from "../services/api";

export function MatchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialJobId = searchParams.get("job") || "job_01";
  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Sync state if URL search params change
  useEffect(() => {
    const jobParam = searchParams.get("job");
    if (jobParam && jobParam !== selectedJobId) {
      setSelectedJobId(jobParam);
    }
  }, [searchParams]);

  // Fetch match report when selected job changes
  useEffect(() => {
    let isMounted = true;
    async function loadReport() {
      setLoading(true);
      try {
        const data = await api.matching.getMatchReport(selectedJobId);
        if (isMounted) {
          setReport(data);
        }
      } catch (err) {
        console.error("Failed to fetch match report:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    loadReport();
    return () => {
      isMounted = false;
    };
  }, [selectedJobId]);

  const handleJobChange = (newJobId) => {
    setSelectedJobId(newJobId);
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

  // Score status indicator
  const score = report?.matchScore ?? currentJob?.matchScore ?? 90;
  const isExceptional = score >= 90;
  const isStrong = score >= 80 && score < 90;

  // SVG Gauge calculations
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 pb-16">
      
      {/* Top Header & Breadcrumb Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold">
            <Target className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>AI Semantic Fit Report</span>
            <span className="w-1 h-1 rounded-full bg-[#FBB72E]" />
            <span className="text-[#64748B] font-normal">Real-Time Vector Match</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#011940] tracking-tight">
            Job Match & Compatibility Report
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-2xl leading-relaxed">
            Multi-dimensional vector analysis comparing student resume signals with verified campus job descriptions.
          </p>
        </div>

        {/* Action Controls: Job Selector & Links */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          {/* Job Dropdown Selector */}
          <div className="w-full sm:w-auto relative flex items-center bg-white border border-[#E2E8F0] shadow-xs rounded-xl px-3 py-2">
            <Briefcase className="w-4 h-4 text-[#011940] shrink-0 mr-2" />
            <select
              id="job-selector"
              aria-label="Select Target Job Drive"
              value={selectedJobId}
              onChange={(e) => handleJobChange(e.target.value)}
              className="w-full sm:w-48 md:w-56 bg-transparent text-xs sm:text-sm text-[#181818] font-semibold focus:outline-hidden cursor-pointer truncate"
            >
              {mockJobs.map((j) => (
                <option key={j.id} value={j.id} className="text-[#181818]">
                  {j.company} — {j.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={handleShareReport}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-[#E2E8F0] text-[#181818] hover:bg-slate-50 transition-colors shadow-xs cursor-pointer shrink-0"
              title="Copy Report Link"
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

            <Link
              to={currentRole === "placement" ? "/placement/jobs" : "/student/dashboard"}
              className="shrink-0"
            >
              <Button variant="secondary" size="sm">
                <span className="whitespace-nowrap">
                  {currentRole === "placement" ? "All Drives" : "Dashboard"}
                </span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Compatibility Showcase Card - Midnight Navy Branding */}
      <div className="rounded-2xl sm:rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] p-5 sm:p-7 md:p-8 space-y-6 sm:space-y-8 shadow-xl relative overflow-hidden">
        
        {/* Subtle Background Glow Accents */}
        <div className="absolute top-0 right-0 w-80 h-80 bg-[#FBB72E]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-[#072658]/40 rounded-full blur-3xl pointer-events-none" />

        {/* Company & Overall Score Top Row */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-[#0f2d5c]">
          
          {/* Company Details */}
          <div className="flex items-start sm:items-center gap-4">
            <img
              src={currentJob.logo}
              alt={currentJob.company}
              className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl object-cover ring-2 ring-[#0f2d5c] shadow-md shrink-0 bg-white"
            />
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#FBB72E] tracking-wide">
                  {currentJob.company}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FBB72E]/15 text-[#FBB72E] border border-[#FBB72E]/30 font-semibold">
                  {currentJob.type || "Full-Time"}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold text-white tracking-tight leading-snug">
                {currentJob.title}
              </h2>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300">
                <span>Candidate: <strong className="text-white">{report?.candidateName || user?.name || "Aarav Sharma"}</strong></span>
                <span className="text-slate-500">•</span>
                <span>CGPA: <strong className="text-[#FBB72E]">{user?.cgpa || "8.92"}</strong></span>
                <span className="text-slate-500">•</span>
                <span>Location: {currentJob.location || "Bengaluru (Hybrid)"}</span>
              </div>
            </div>
          </div>

          {/* Overall Match Circular Gauge & Recommendation Card */}
          <div className="flex items-center gap-4 sm:gap-6 bg-[#00102b] p-3.5 sm:p-4 rounded-2xl border border-[#0f2d5c] shrink-0 self-start sm:self-auto w-full sm:w-auto justify-between sm:justify-start">
            {/* SVG Circular Ring Gauge */}
            <div className="relative w-20 h-20 sm:w-22 sm:h-22 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 90 90">
                <circle
                  cx="45"
                  cy="45"
                  r={radius}
                  stroke="#011940"
                  strokeWidth="7"
                  fill="transparent"
                />
                <circle
                  cx="45"
                  cy="45"
                  r={radius}
                  stroke="#FBB72E"
                  strokeWidth="7"
                  strokeDasharray={circumference}
                  strokeDashoffset={loading ? circumference : strokeDashoffset}
                  strokeLinecap="round"
                  fill="transparent"
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl sm:text-2xl font-black text-[#FBB72E] leading-none">
                  {score}%
                </span>
                <span className="text-[9px] text-slate-400 font-medium uppercase mt-0.5 tracking-wider">
                  Overall
                </span>
              </div>
            </div>

            {/* Recommendation Legend */}
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-semibold block uppercase tracking-wider">
                Recruiter Verdict
              </span>
              <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#FBB72E]">
                <CheckCircle2 className="w-4 h-4 text-[#FBB72E] shrink-0" />
                <span>{isExceptional ? "Highly Recommended" : isStrong ? "Strong Contender" : "Candidate in Review"}</span>
              </div>
              <p className="text-[11px] text-slate-300 max-w-[180px] leading-tight">
                {isExceptional
                  ? "Exceeds 90% benchmark threshold for immediate interview call."
                  : "Meets primary eligibility criteria with targeted ramp-up."}
              </p>
            </div>
          </div>
        </div>

        {/* 4 Dimension Metrics - Responsive Grid (1 col on mobile, 2 on tablet, 4 on desktop) */}
        <div className="grid grid-cols-1 xs:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 relative z-10">
          
          {/* Dimension 1: Core Skills */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#FBB72E]" /> Core Skills Match
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#011940] text-slate-300 border border-[#0f2d5c]">
                Weight 40%
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xl sm:text-2xl font-black text-[#FBB72E]">
                  {report?.breakdown?.skillsMatch || 95}%
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">9 of 10 Skills</span>
              </div>
              <div className="w-full bg-[#011940] h-2 rounded-full overflow-hidden border border-[#0f2d5c]">
                <div
                  className="bg-[#FBB72E] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${report?.breakdown?.skillsMatch || 95}%` }}
                />
              </div>
            </div>
          </div>

          {/* Dimension 2: Experience & Projects */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#FBB72E]" /> Experience & Projects
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#011940] text-slate-300 border border-[#0f2d5c]">
                Weight 30%
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xl sm:text-2xl font-black text-[#FBB72E]">
                  {report?.breakdown?.experienceFit || 92}%
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">2 Verified Projects</span>
              </div>
              <div className="w-full bg-[#011940] h-2 rounded-full overflow-hidden border border-[#0f2d5c]">
                <div
                  className="bg-[#FBB72E] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${report?.breakdown?.experienceFit || 92}%` }}
                />
              </div>
            </div>
          </div>

          {/* Dimension 3: Academic Eligibility */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-[#FBB72E]" /> Academic Eligibility
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#011940] text-slate-300 border border-[#0f2d5c]">
                Weight 15%
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xl sm:text-2xl font-black text-[#FBB72E]">
                  {report?.breakdown?.educationCgpa || 96}%
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">CGPA 8.92 &gt; 7.5 Min</span>
              </div>
              <div className="w-full bg-[#011940] h-2 rounded-full overflow-hidden border border-[#0f2d5c]">
                <div
                  className="bg-[#FBB72E] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${report?.breakdown?.educationCgpa || 96}%` }}
                />
              </div>
            </div>
          </div>

          {/* Dimension 4: Culture & Role Alignment */}
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-300 font-medium flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-[#FBB72E]" /> Culture & Readiness
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-md bg-[#011940] text-slate-300 border border-[#0f2d5c]">
                Weight 15%
              </span>
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xl sm:text-2xl font-black text-[#FBB72E]">
                  {report?.breakdown?.cultureAlignment || 90}%
                </span>
                <span className="text-[11px] text-emerald-400 font-medium">Team Synergy</span>
              </div>
              <div className="w-full bg-[#011940] h-2 rounded-full overflow-hidden border border-[#0f2d5c]">
                <div
                  className="bg-[#FBB72E] h-2 rounded-full transition-all duration-500"
                  style={{ width: `${report?.breakdown?.cultureAlignment || 90}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* AI Recruiter Diagnostic Narrative */}
        <div className="p-4 sm:p-6 rounded-2xl bg-[#00102b] border border-[#0f2d5c] space-y-3 relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#FBB72E] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#FBB72E]" /> AI Recruiter Synthesis
            </span>
            <span className="text-[10px] text-slate-400">
              Evaluated against {currentJob.applicantsCount || 140}+ applicant pool
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
            {report?.aiAnalysis || "Evaluating candidate compatibility across technical stack, API fundamentals, and academic standing..."}
          </p>
        </div>
      </div>

      {/* Keywords Comparison Grid (1 col on phone, 2 cols on tablet & desktop) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Matched Keywords & Competencies */}
        <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#E2E8F0] shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#011940] flex items-center gap-2">
                <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600 shrink-0" />
                <span>Matched Skills & Credentials</span>
              </h3>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold shrink-0">
                {report?.matchingKeywords?.length || 9} Verified
              </span>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              These competencies from your verified profile directly fulfill core requirements in the job description.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {(report?.matchingKeywords || [
                "React", "FastAPI", "Python", "PostgreSQL", "Docker", "REST API", "Git", "Tailwind CSS", "Data Structures"
              ]).map((kw, i) => (
                <span
                  key={i}
                  className="text-xs px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/90 text-emerald-800 font-semibold flex items-center gap-1.5 shadow-2xs hover:bg-emerald-100/70 transition-colors"
                >
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{kw}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] text-[11px] text-[#64748B] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#FBB72E] shrink-0" />
            <span>Demonstrates high technical alignment for first-round technical screening.</span>
          </div>
        </div>

        {/* Right Column: Missing / Growth Areas */}
        <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#E2E8F0] shadow-xs space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm sm:text-base font-bold text-[#011940] flex items-center gap-2">
                <AlertCircle className="w-4.5 h-4.5 text-[#FBB72E] shrink-0" />
                <span>Growth Areas & Gap Skills</span>
              </h3>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold shrink-0">
                {report?.missingKeywords?.length || 3} Secondary Gaps
              </span>
            </div>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Optional or secondary qualifications. Bridging these skills will strengthen your candidacy for final round placement.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {(report?.missingKeywords || ["AWS Lambda", "Kubernetes", "GraphQL"]).map((kw, i) => (
                <span
                  key={i}
                  className="text-xs px-3 py-1.5 rounded-xl bg-amber-50/80 border border-amber-200 text-amber-900 font-medium flex items-center gap-1.5 shadow-2xs"
                >
                  <XCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>{kw}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-[#64748B] leading-snug">
              Add these skills to your active study roadmap to push fit past 98%.
            </p>
            <Link to="/student/skill-gap" className="shrink-0">
              <button
                type="button"
                className="w-full sm:w-auto text-xs px-3 py-1.5 rounded-lg bg-[#011940] text-white hover:bg-[#072658] font-semibold transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>Diagnose Matrix</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </Link>
          </div>
        </div>
      </div>

      {/* Actionable Next Steps - 3 Column Responsive Banner */}
      <div className="p-5 sm:p-6 rounded-2xl sm:rounded-3xl bg-white border border-[#E2E8F0] shadow-xs space-y-4">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[#011940]">
            Recommended Preparation Actions for {currentJob.company}
          </h3>
          <p className="text-xs text-[#64748B] mt-0.5">
            Turn your match score into a successful interview with targeted practice tools.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          {/* Action 1 */}
          <Link
            to="/student/interview-prep"
            className="group p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all flex flex-col justify-between space-y-3"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#011940] px-2 py-0.5 rounded-md bg-[#011940]/10 inline-block mb-2">
                Interview Simulator
              </span>
              <h4 className="text-sm font-bold text-[#181818] group-hover:text-[#011940] flex items-center gap-1">
                <span>Practice Role Questions</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Rehearse technical and system design questions tailored for {currentJob.title}.
              </p>
            </div>
            <span className="text-xs font-bold text-[#011940] flex items-center gap-1">
              Start Simulation &rarr;
            </span>
          </Link>

          {/* Action 2 */}
          <Link
            to="/student/skill-gap"
            className="group p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all flex flex-col justify-between space-y-3"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#011940] px-2 py-0.5 rounded-md bg-[#011940]/10 inline-block mb-2">
                Skill Diagnostics
              </span>
              <h4 className="text-sm font-bold text-[#181818] group-hover:text-[#011940] flex items-center gap-1">
                <span>Analyze Skill Gaps</span>
                <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h4>
              <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                Prioritize missing competencies and view target benchmarks for this drive.
              </p>
            </div>
            <span className="text-xs font-bold text-[#011940] flex items-center gap-1">
              View Matrix &rarr;
            </span>
          </Link>

          {/* Action 3 */}
          <Link
            to="/student/roadmap"
            className="group p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-slate-100/70 transition-all flex flex-col justify-between space-y-3"
          >
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#011940] px-2 py-0.5 rounded-md bg-[#011940]/10 inline-block mb-2">
                Study Schedule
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

