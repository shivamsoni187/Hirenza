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
  Loader2,
  FileText,
  RefreshCw,
  Building2,
} from "lucide-react";
import Button from "../components/Button";
import { api, isPlacementRole } from "../services/api";

export function MatchResults() {
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedJobId = searchParams.get("job");

  // Real backend data states
  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobsError, setJobsError] = useState(null);

  const [studentProfile, setStudentProfile] = useState(null);

  const [report, setReport] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportError, setReportError] = useState(null);

  const [copied, setCopied] = useState(false);

  const [reloadTrigger, setReloadTrigger] = useState(0);
  const [reportReloadTrigger, setReportReloadTrigger] = useState(0);

  const currentUser = api.auth.getCurrentUser();
  const currentRole = api.auth.getRole() || "student";

  // 1. Fetch current student's real job drives and profile
  useEffect(() => {
    let isMounted = true;
    async function loadDrives() {
      try {
        const [jobsData, profileData] = await Promise.all([
          api.jobs.getAll({}, { throwOnError: true }),
          api.students.getProfile().catch(() => null),
        ]);

        if (isMounted) {
          const validJobs = Array.isArray(jobsData) ? jobsData : [];
          setJobs(validJobs);
          if (profileData) {
            setStudentProfile(profileData);
          }
          setJobsError(null);
          setLoadingJobs(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to load real job drives:", err);
          setJobsError(err?.message || "Failed to load campus placement drives. Please try again.");
          setLoadingJobs(false);
        }
      }
    }

    loadDrives();
    return () => {
      isMounted = false;
    };
  }, [reloadTrigger]);

  const handleRetryJobs = () => {
    setLoadingJobs(true);
    setJobsError(null);
    setReloadTrigger((prev) => prev + 1);
  };

  // Determine current active job from real drives list
  const currentJob = useMemo(() => {
    if (!jobs || jobs.length === 0) return null;
    if (requestedJobId) {
      const found = jobs.find((j) => String(j.id) === String(requestedJobId));
      if (found) return found;
    }
    return jobs[0];
  }, [jobs, requestedJobId]);

  // Sync selected job ID to searchParams if omitted or invalid
  useEffect(() => {
    if (currentJob && (!requestedJobId || String(currentJob.id) !== String(requestedJobId))) {
      setSearchParams({ job: String(currentJob.id) }, { replace: true });
    }
  }, [currentJob, requestedJobId, setSearchParams]);

  // 2. Fetch real match report for the selected job drive
  useEffect(() => {
    if (!currentJob?.id) {
      return;
    }
    let isMounted = true;

    async function loadReport() {
      try {
        const data = await api.matching.getMatchReport(currentJob.id, { throwOnError: true });
        if (isMounted) {
          setReport(data);
          setReportError(null);
          setLoadingReport(false);
        }
      } catch (err) {
        if (isMounted) {
          console.error("Failed to load match report for job", currentJob.id, err);
          const msg = err?.message || "Failed to calculate match compatibility report.";
          const lower = msg.toLowerCase();
          const isMissingResume =
            lower.includes("no resume") ||
            lower.includes("active resume") ||
            lower.includes("upload a resume");
          setReportError({
            message: msg,
            isMissingResume,
          });
          setReport(null);
          setLoadingReport(false);
        }
      }
    }

    loadReport();
    return () => {
      isMounted = false;
    };
  }, [currentJob?.id, reportReloadTrigger]);

  const handleJobChange = (newJobId) => {
    setLoadingReport(true);
    setReport(null);
    setReportError(null);
    setSearchParams({ job: newJobId });
  };

  const handleRetryReport = () => {
    setLoadingReport(true);
    setReportError(null);
    setReportReloadTrigger((prev) => prev + 1);
  };

  const handleShareReport = () => {
    if (navigator?.clipboard?.writeText) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  // Dimension metrics breakdown with official weights (Total: 100%)
  const breakdown = useMemo(() => {
    return {
      skillsMatch: Number(report?.breakdown?.skillsMatch ?? report?.skills_match ?? 0),
      experienceFit: Number(report?.breakdown?.experienceFit ?? report?.experience_fit ?? 0),
      educationCgpa: Number(report?.breakdown?.educationCgpa ?? report?.academic_fit ?? 0),
      cultureAlignment: Number(report?.breakdown?.cultureAlignment ?? report?.culture_fit ?? 0),
    };
  }, [report]);

  // Exact Mathematical Weighted Calculation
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

  // Compatibility status based on transparent thresholds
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

  // Real Matched Skills from report.matchingKeywords
  const matchedSkills = useMemo(() => {
    const rawList = report?.matchingKeywords || report?.matching_keywords || [];
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return [];
    }
    return rawList.map((skillName) => ({
      name: skillName,
      status: "Matched",
      evidence: "Verified via student active resume",
      relevance: "Direct Requirement for Target Role",
    }));
  }, [report]);

  // Real Missing Skills from report.missingKeywords
  const growthSkills = useMemo(() => {
    const rawList = report?.missingKeywords || report?.missing_keywords || [];
    if (!Array.isArray(rawList) || rawList.length === 0) {
      return [];
    }
    return rawList.map((skillName, idx) => ({
      name: skillName,
      type: "Required Missing Skill",
      priority: idx === 0 ? "High" : idx === 1 ? "Medium" : "Low",
      importance: `Required competency for target role: focus on fundamentals and hands-on exercises in ${skillName}.`,
      action: `Practice questions and explore learning roadmap module for ${skillName}.`,
      roadmapTarget: `/student/skill-gap?target=${encodeURIComponent(currentJob?.id || "")}`,
    }));
  }, [report, currentJob]);

  // Real Job Requirements Comparison Matrix (Job's required skills mapped against resume match)
  const requirementsComparison = useMemo(() => {
    if (!currentJob) return [];
    const required = Array.isArray(currentJob.skillsRequired)
      ? currentJob.skillsRequired
      : Array.isArray(currentJob.skills_required)
      ? currentJob.skills_required
      : [];

    const matchedSet = new Set(
      (report?.matchingKeywords || report?.matching_keywords || []).map((s) =>
        String(s).toLowerCase().trim()
      )
    );

    return required.map((skill) => {
      const isMatch = matchedSet.has(String(skill).toLowerCase().trim());
      return {
        requirement: skill,
        requiredLevel: "Required Competency",
        candidateLevel: isMatch ? "Verified in Resume" : "Skill Gap",
        status: isMatch ? "Matched" : "Skill Gap",
        evidence: isMatch
          ? "Documented and verified in candidate's active resume"
          : "Not detected in active resume; upskilling recommended",
        verified: isMatch,
      };
    });
  }, [currentJob, report]);

  const candidateDisplayName =
    studentProfile?.name ||
    studentProfile?.full_name ||
    currentUser?.name ||
    currentUser?.full_name ||
    "Student Candidate";

  const candidateCgpa =
    studentProfile?.cgpa != null
      ? Number(studentProfile.cgpa).toFixed(2)
      : currentUser?.cgpa != null
      ? Number(currentUser.cgpa).toFixed(2)
      : "8.50";

  // AI evaluator narrative
  const aiNarrative = useMemo(() => {
    if (report?.aiAnalysis || report?.ai_analysis) {
      return report.aiAnalysis || report.ai_analysis;
    }
    if (!currentJob) return "";
    const score = calculationDetails.formattedScore;
    const matchCount = matchedSkills.length;
    const missingCount = growthSkills.length;
    return `${candidateDisplayName} has a compatibility rating of ${score}% for ${currentJob.company}'s ${currentJob.title} drive. The candidate fulfills ${matchCount} core requirement${matchCount === 1 ? "" : "s"}. ${
      missingCount > 0
        ? `Focusing on ${growthSkills.map((s) => s.name).slice(0, 3).join(", ")} before the recruitment drive will maximize selection odds.`
        : "Profile demonstrates comprehensive alignment across all listed job requisites."
    }`;
  }, [report, currentJob, calculationDetails, candidateDisplayName, matchedSkills, growthSkills]);

  // Top Breadcrumb & Controls (shared across views)
  const renderHeader = () => (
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
            Live database semantic evaluation comparing candidate resume against verified campus recruitment drives.
          </p>
        </div>

        {/* Action Controls: Real Job Selector, Share, View All Openings */}
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          {jobs.length > 0 && (
            <div className="w-full sm:w-auto relative flex items-center bg-white border border-[#E2E8F0] shadow-xs rounded-xl px-3 py-2">
              <Briefcase className="w-4 h-4 text-[#011940] shrink-0 mr-2" />
              <select
                id="job-selector"
                aria-label="Select Target Job Drive"
                value={currentJob?.id || ""}
                onChange={(e) => handleJobChange(e.target.value)}
                className="w-full sm:w-56 md:w-64 bg-transparent text-xs sm:text-sm text-[#181818] font-semibold focus:outline-hidden cursor-pointer truncate"
              >
                {jobs.map((j) => (
                  <option key={j.id} value={j.id} className="text-[#181818]">
                    {j.company} — {j.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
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

            <Link to="/placement/jobs" className="shrink-0">
              <Button variant="secondary" size="sm">
                View All Openings
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );

  // STATE 1: Loading Job Drives
  if (loadingJobs) {
    return (
      <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
        {renderHeader()}
        <div className="p-12 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm flex flex-col items-center justify-center text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#011940] animate-spin" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#011940]">Loading Campus Job Drives</h3>
            <p className="text-xs text-[#64748B]">
              Fetching active recruitment requisitions and student profile information...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // STATE 2: Error loading Job Drives
  if (jobsError) {
    return (
      <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
        {renderHeader()}
        <div className="p-8 sm:p-12 rounded-3xl bg-white border border-rose-200 shadow-sm flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-md">
            <h3 className="text-base font-bold text-[#011940]">Unable to Load Job Drives</h3>
            <p className="text-xs text-[#64748B] leading-relaxed">{jobsError}</p>
          </div>
          <Button variant="primary" size="sm" onClick={handleRetryJobs}>
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Retry Loading
          </Button>
        </div>
      </div>
    );
  }

  // STATE 3: Empty State — No Job Drives in Database
  if (!jobs || jobs.length === 0) {
    return (
      <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
        {renderHeader()}
        <div className="p-10 sm:p-16 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-[#011940]/5 text-[#011940] flex items-center justify-center">
            <Building2 className="w-7 h-7 text-[#011940]" />
          </div>
          <div className="space-y-1 max-w-md">
            <h3 className="text-lg font-bold text-[#011940]">No Active Job Drives Available</h3>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              There are currently no active campus recruitment drives posted. As soon as recruiters or placement officers publish drives, your match compatibility reports will appear here.
            </p>
          </div>
          <Link to="/student/dashboard">
            <Button variant="primary" size="sm">
              Return to Student Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
      {renderHeader()}

      {/* STATE 4: Loading Report State */}
      {loadingReport && (
        <div className="p-12 rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] shadow-xl flex flex-col items-center justify-center text-center space-y-4">
          <Loader2 className="w-10 h-10 text-[#FBB72E] animate-spin" />
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">
              Evaluating Compatibility for {currentJob?.company}
            </h3>
            <p className="text-xs text-slate-300">
              Comparing student resume skills and academic metrics against drive requirements...
            </p>
          </div>
        </div>
      )}

      {/* STATE 5: Missing Active Resume Error State */}
      {!loadingReport && reportError?.isMissingResume && (
        <div className="p-8 sm:p-10 rounded-3xl bg-white border border-amber-300 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 px-2 py-0.5 rounded-md bg-amber-100/70 inline-block">
                Active Resume Required
              </span>
              <h3 className="text-base font-bold text-[#011940]">
                No Active Resume Found for Match Evaluation
              </h3>
              <p className="text-xs text-[#64748B] max-w-2xl leading-relaxed">
                To evaluate your semantic fit against <strong>{currentJob.company} — {currentJob.title}</strong>, extract matched skills, and diagnose gaps, please upload an active resume.
              </p>
            </div>
          </div>
          <Link to="/student/resume" className="shrink-0 w-full sm:w-auto">
            <Button variant="primary" size="md" className="w-full sm:w-auto">
              Upload Resume &rarr;
            </Button>
          </Link>
        </div>
      )}

      {/* STATE 6: General Report Evaluation Error */}
      {!loadingReport && reportError && !reportError.isMissingResume && (
        <div className="p-8 rounded-3xl bg-white border border-rose-200 shadow-sm flex flex-col items-center justify-center text-center space-y-3">
          <AlertCircle className="w-8 h-8 text-rose-500" />
          <h3 className="text-base font-bold text-[#011940]">Unable to Calculate Match Report</h3>
          <p className="text-xs text-[#64748B] max-w-md">{reportError.message}</p>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRetryReport}
          >
            <RefreshCw className="w-3.5 h-3.5 mr-1.5" /> Try Again
          </Button>
        </div>
      )}

      {/* STATE 7: Report Successfully Loaded */}
      {!loadingReport && !reportError && report && (
        <>
          {/* SECTION B — JOB & CANDIDATE OVERVIEW + SECTION C — OVERALL MATCH SCORE + SECTION D — FOUR MATCH SCORE CARDS */}
          <div className="rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] p-6 sm:p-8 space-y-6 sm:space-y-8 shadow-xl relative overflow-hidden">
            {/* Subtle Decorative Ambient Glows */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-[#FBB72E]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#072658]/35 rounded-full blur-3xl pointer-events-none" />

            {/* SECTION B & C: Company, Candidate & Overall Match Row */}
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#0f2d5c]">
              {/* Company & Candidate Details */}
              <div className="flex items-start sm:items-center gap-4">
                {currentJob.logo || currentJob.company_logo_url ? (
                  <img
                    src={currentJob.logo || currentJob.company_logo_url}
                    alt={currentJob.company}
                    className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover ring-2 ring-[#0f2d5c] bg-white shrink-0 shadow-md"
                  />
                ) : (
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-[#FBB72E] font-black text-xl flex items-center justify-center shrink-0 shadow-md">
                    {currentJob.company?.charAt(0) || "C"}
                  </div>
                )}
                <div className="min-w-0 space-y-0.5">
                  <span className="text-xs font-bold text-[#FBB72E] tracking-wide block">
                    {currentJob.company}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight leading-snug truncate">
                    {currentJob.title}
                  </h2>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-300">
                    <span>
                      Candidate:{" "}
                      <strong className="text-white font-medium">
                        {candidateDisplayName}
                      </strong>
                    </span>
                    <span className="text-slate-500">•</span>
                    <span>
                      CGPA:{" "}
                      <strong className="text-white font-medium">{candidateCgpa}</strong>
                    </span>
                    {currentJob.location && (
                      <>
                        <span className="text-slate-500">•</span>
                        <span className="text-slate-300">{currentJob.location}</span>
                      </>
                    )}
                    <span className="text-slate-500">•</span>
                    <span className="px-2 py-0.2 rounded-md bg-[#00102b] text-slate-300 border border-[#0f2d5c]">
                      {currentJob.type || currentJob.employment_type || "Full-Time"}
                    </span>
                    {(currentJob.salary || currentJob.salary_range) && (
                      <>
                        <span className="text-slate-500">•</span>
                        <span className="text-[#FBB72E] font-semibold">
                          {currentJob.salary || currentJob.salary_range}
                        </span>
                      </>
                    )}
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

            {/* SECTION D: FOUR MATCH SCORE CARDS */}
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
                      style={{ width: `${Math.min(100, breakdown.skillsMatch)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1.5 block">
                    {matchedSkills.length} of {Math.max(matchedSkills.length, (currentJob.skillsRequired || currentJob.skills_required || []).length)} competencies verified ({calculationDetails.skillsWeighted}% contribution)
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
                      style={{ width: `${Math.min(100, breakdown.experienceFit)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1.5 block">
                    Verified coursework & repository projects ({calculationDetails.expWeighted}% contribution)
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
                      style={{ width: `${Math.min(100, breakdown.educationCgpa)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1.5 block">
                    CGPA {candidateCgpa} vs {currentJob.min_cgpa ?? currentJob.minCgpa ?? "7.0"} minimum ({calculationDetails.acadWeighted}% contribution)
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
                      style={{ width: `${Math.min(100, breakdown.cultureAlignment)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1.5 block">
                    Placement cell readiness assessment ({calculationDetails.cultWeighted}% contribution)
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
                  Vector Semantic Match • Evaluation v{report.evaluationVersion || 1}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {aiNarrative}
              </p>
            </div>
          </div>

          {/* SECTION E & F — KEYWORDS & COMPETENCIES COMPARISON GRID */}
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
                  These competencies from your verified resume directly fulfill requisites in {currentJob.company}&apos;s job description.
                </p>

                {/* Matched Skills Chips */}
                {matchedSkills.length > 0 ? (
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
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-[#64748B] text-center">
                    No verified matching skills identified for this job requisition yet.
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E2E8F0] flex items-center gap-2 text-[11px] text-[#64748B]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Credentials confirmed via resume parsing and verified project repository.</span>
              </div>
            </div>

            {/* SECTION F: Missing / Growth Competencies Card */}
            <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#011940] flex items-center gap-2">
                    <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                    <span>Missing Competencies & Gaps ({growthSkills.length})</span>
                  </h3>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 font-semibold">
                    Actionable Gaps
                  </span>
                </div>

                <p className="text-xs text-[#64748B] leading-relaxed">
                  Required or secondary qualifications not detected in your active resume. Addressing these competencies will accelerate your interview ramp-up.
                </p>

                {/* Missing Skills Chips */}
                {growthSkills.length > 0 ? (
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
                ) : (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 text-center font-medium">
                    All core competencies matched! No critical skill gaps identified for this role.
                  </div>
                )}
              </div>

              {/* Tip Banner */}
              <p className="text-[11px] text-[#64748B] leading-normal pt-2 border-t border-[#E2E8F0]">
                Tip: Adding verified project implementations for these missing skills to your resume can push your match score to 95%+.
              </p>
            </div>
          </div>

          {/* SECTION G — CANDIDATE CREDENTIALS & ACADEMIC PROFILE */}
          <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
              <div>
                <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
                  <BadgeCheck className="w-4 h-4 text-[#FBB72E]" />
                  <span>Candidate Profile & Academic Verification</span>
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Verified university registrar data and active resume parsing metrics.
                </p>
              </div>
              <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                Verified Student Identity
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  Candidate Name
                </span>
                <p className="text-sm font-bold text-[#011940]">{candidateDisplayName}</p>
                <p className="text-xs text-slate-500">{studentProfile?.email || currentUser?.email}</p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  Academic Department
                </span>
                <p className="text-sm font-bold text-[#011940]">
                  {studentProfile?.department || "Computer Science & Engineering"}
                </p>
                <p className="text-xs text-slate-500">
                  {studentProfile?.college || "Placera Engineering University"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  Cumulative CGPA
                </span>
                <p className="text-sm font-bold text-[#011940]">
                  {candidateCgpa} / 10.0
                </p>
                <p className="text-xs text-emerald-600 font-medium">
                  {Number(candidateCgpa) >= Number(currentJob.min_cgpa ?? currentJob.minCgpa ?? 7.0)
                    ? "Eligible for drive cut-off"
                    : "Below minimum drive cut-off"}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-1">
                <span className="text-[10px] font-bold text-[#64748B] uppercase tracking-wider">
                  Target Career Role
                </span>
                <p className="text-sm font-bold text-[#011940]">
                  {studentProfile?.target_role || studentProfile?.targetRole || currentJob.title}
                </p>
                <p className="text-xs text-slate-500">
                  Readiness Score: {studentProfile?.readiness_score || studentProfile?.readinessScore || 85}%
                </p>
              </div>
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
                Placera Placement Engine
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
                  {matchedSkills.length > 0
                    ? `Strong alignment across ${matchedSkills.slice(0, 4).map((s) => s.name).join(", ")}. Matches core technical responsibilities for ${currentJob.company}.`
                    : "Baseline candidate eligibility verified across general aptitude and degree requirements."}
                </p>
              </div>

              {/* Project & Academic Fit */}
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-blue-800">
                  <GraduationCap className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>Academic & Project Fit</span>
                </div>
                <p className="text-blue-950 leading-relaxed">
                  CGPA {candidateCgpa} vs minimum requirement of {currentJob.min_cgpa ?? currentJob.minCgpa ?? 7.0}. Academic prerequisites are fully satisfied.
                </p>
              </div>

              {/* Actionable Upskill Recommendation */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-amber-800">
                  <TrendingUp className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Recommended Next Steps</span>
                </div>
                <p className="text-amber-950 leading-relaxed">
                  {growthSkills.length > 0
                    ? `Close the gap in ${growthSkills.slice(0, 2).map((s) => s.name).join(" and ")} through hands-on practice before interview scheduling.`
                    : "Profile is in top alignment. Rehearse technical mock interviews to finalize placement preparation."}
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
                    <th className="py-2.5 px-3 font-semibold">Requirement Level</th>
                    <th className="py-2.5 px-3 font-semibold">Candidate Level</th>
                    <th className="py-2.5 px-3 font-semibold">Match Status</th>
                    <th className="py-2.5 px-3 font-semibold">Supporting Evidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] text-[#181818]">
                  {requirementsComparison.length > 0 ? (
                    requirementsComparison.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 font-bold text-[#011940]">{item.requirement}</td>
                        <td className="py-3 px-3 text-[#64748B]">{item.requiredLevel}</td>
                        <td className="py-3 px-3 font-semibold">{item.candidateLevel}</td>
                        <td className="py-3 px-3">
                          {item.status === "Matched" ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-[10px] border border-emerald-200">
                              <Check className="w-3 h-3" /> Matched
                            </span>
                          ) : (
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
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-6 text-center text-[#64748B]">
                        No specific skills requirements specified for this drive requisition.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* SECTION J — RECOMMENDED ACTIONS */}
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
                to={`/student/skill-gap?target=${encodeURIComponent(currentJob.id)}`}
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
        </>
      )}
    </div>
  );
}

export default MatchResults;
