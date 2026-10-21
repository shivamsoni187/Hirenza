import { useState, useMemo, useEffect, useCallback } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Users,
  Search,
  Briefcase,
  Target,
  Download,
  Filter,
  CheckCircle2,
  AlertCircle,
  ArrowUpDown,
  X,
  Award,
  RefreshCw,
} from "lucide-react";
import Button from "../components/Button";
import { api } from "../services/api";

const STATUS_DISPLAY_MAP = {
  APPLIED: "Under Review",
  UNDER_REVIEW: "Under Review",
  SHORTLISTED: "Shortlisted",
  INTERVIEW_SCHEDULED: "Interview Scheduled",
  SELECTED: "Selected",
  REJECTED: "Rejected",
};

export function CandidateRankings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedJobId = searchParams.get("job") || "all";

  // State management
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [isLoadingCandidates, setIsLoadingCandidates] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [updatingAppId, setUpdatingAppId] = useState(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [scoreFilter, setScoreFilter] = useState("All");
  const [sortBy, setSortBy] = useState("score-desc");
  const [notification, setNotification] = useState(null);

  // Load real job drives for filtering
  useEffect(() => {
    let isMounted = true;
    async function loadJobs() {
      try {
        const liveJobs = await api.jobs.getAll();
        if (isMounted) {
          setJobs(Array.isArray(liveJobs) ? liveJobs : []);
        }
      } catch (err) {
        console.warn("Could not load job drives for rankings filter:", err.message);
      }
    }
    loadJobs();
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch real candidate rankings from backend
  const fetchRankings = useCallback(async () => {
    setIsLoadingCandidates(true);
    setLoadError(null);
    try {
      const data = await api.candidates.getRankings(
        selectedJobId === "all" ? null : selectedJobId
      );
      setCandidates(Array.isArray(data) ? data : []);
    } catch (err) {
      setLoadError(err.message || "Failed to load candidate rankings. Please verify permissions.");
      setCandidates([]);
    } finally {
      setIsLoadingCandidates(false);
    }
  }, [selectedJobId]);

  useEffect(() => {
    let isMounted = true;
    async function executeFetch() {
      setIsLoadingCandidates(true);
      setLoadError(null);
      try {
        const data = await api.candidates.getRankings(
          selectedJobId === "all" ? null : selectedJobId
        );
        if (isMounted) {
          setCandidates(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (isMounted) {
          setLoadError(err.message || "Failed to load candidate rankings.");
          setCandidates([]);
        }
      } finally {
        if (isMounted) {
          setIsLoadingCandidates(false);
        }
      }
    }
    executeFetch();
    return () => {
      isMounted = false;
    };
  }, [selectedJobId]);

  // Get current active job (if specific job is selected)
  const activeJob = useMemo(() => {
    if (selectedJobId === "all") return null;
    return jobs.find((j) => j.id === selectedJobId) || null;
  }, [jobs, selectedJobId]);

  // Handle status updates with real backend persistence
  const handleStatusChange = async (candidate, newStatus) => {
    const appId = candidate.application_id || candidate.id;
    if (!appId || updatingAppId) return;

    setUpdatingAppId(appId);
    try {
      const updated = await api.candidates.updateStatus(appId, newStatus);
      const displayStatus = STATUS_DISPLAY_MAP[updated.status] || updated.status || newStatus;

      setCandidates((prev) =>
        prev.map((c) =>
          (c.application_id === appId || c.id === appId)
            ? { ...c, status: displayStatus }
            : c
        )
      );

      setNotification({
        type: "success",
        message: `Status for ${candidate.name} updated to "${displayStatus}"`,
      });
      setTimeout(() => setNotification(null), 4000);
    } catch (err) {
      setNotification({
        type: "error",
        message: `Failed to update status for ${candidate.name}: ${err.message}`,
      });
      setTimeout(() => setNotification(null), 6000);
    } finally {
      setUpdatingAppId(null);
    }
  };

  // Filter and sort candidates
  const processedCandidates = useMemo(() => {
    let result = [...candidates];

    // 1. Search filter (Name, Department, Email, Skills)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          (c.name && c.name.toLowerCase().includes(q)) ||
          (c.department && c.department.toLowerCase().includes(q)) ||
          (c.email && c.email.toLowerCase().includes(q)) ||
          (Array.isArray(c.skills) && c.skills.some((s) => s.toLowerCase().includes(q)))
      );
    }

    // 2. Status filter
    if (statusFilter !== "All") {
      result = result.filter(
        (c) => (c.status || "").toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // 3. Score filter (min match score)
    if (scoreFilter !== "All") {
      const minScore = parseInt(scoreFilter, 10);
      result = result.filter((c) => (c.matchScore ?? c.match_score ?? 0) >= minScore);
    }

    // 4. Sorting (default highest score to lowest)
    result.sort((a, b) => {
      const scoreA = a.matchScore ?? a.match_score ?? -1;
      const scoreB = b.matchScore ?? b.match_score ?? -1;
      const cgpaA = a.cgpa ?? -1;
      const cgpaB = b.cgpa ?? -1;
      const nameA = a.name || "";
      const nameB = b.name || "";

      if (sortBy === "score-desc") return scoreB - scoreA;
      if (sortBy === "score-asc") return scoreA - scoreB;
      if (sortBy === "cgpa-desc") return cgpaB - cgpaA;
      if (sortBy === "name-asc") return nameA.localeCompare(nameB);
      return 0;
    });

    return result;
  }, [candidates, searchQuery, statusFilter, scoreFilter, sortBy]);

  // RFC 4180 compliant CSV field escaping
  const escapeCSV = (value) => {
    if (value === null || value === undefined) return "";
    const stringValue = String(value);
    if (stringValue.includes('"') || stringValue.includes(",") || stringValue.includes("\n") || stringValue.includes("\r")) {
      return `"${stringValue.replace(/"/g, '""')}"`;
    }
    return stringValue;
  };

  // Client-side CSV export for Verified Shortlist
  const handleExportCSV = () => {
    const headers = ["Candidate Name", "Email", "Department", "CGPA", "Match Score", "Status"];

    const rows = processedCandidates.map((c) => [
      escapeCSV(c.name),
      escapeCSV(c.email),
      escapeCSV(c.department),
      escapeCSV(c.cgpa),
      escapeCSV(c.matchScore ?? c.match_score),
      escapeCSV(c.status),
    ]);

    const csvContent = [headers.map(escapeCSV).join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Placera_Shortlist_${activeJob ? (activeJob.title || "Drive").replace(/\s+/g, "_") : "All_Drives"}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setNotification({
      type: "success",
      message: `Exported ${processedCandidates.length} candidate records to CSV.`,
    });
    setTimeout(() => setNotification(null), 3500);
  };

  const resetFilters = () => {
    setSearchParams({});
    setSearchQuery("");
    setStatusFilter("All");
    setScoreFilter("All");
    setSortBy("score-desc");
  };

  const handleJobSelectChange = (newJobId) => {
    if (newJobId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ job: newJobId });
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Interview Scheduled":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Shortlisted":
        return "bg-[#FBB72E]/15 text-[#181818] border-[#FBB72E]/40";
      case "Selected":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "Rejected":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Under Review":
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  const avgMatchScore = useMemo(() => {
    if (processedCandidates.length === 0) return 0;
    const total = processedCandidates.reduce(
      (acc, c) => acc + (c.matchScore ?? c.match_score ?? 0),
      0
    );
    return Math.round(total / processedCandidates.length);
  }, [processedCandidates]);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Users className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>AI Automated Talent Pipeline & Match Leaderboard</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Candidate Leaderboard & Rankings
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Real-time multi-dimensional vector matching against campus job drives, CGPA eligibility, and skill sets.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            icon={RefreshCw}
            onClick={fetchRankings}
            disabled={isLoadingCandidates}
          >
            Refresh
          </Button>
          <Button
            variant="secondary"
            icon={Download}
            onClick={handleExportCSV}
            disabled={processedCandidates.length === 0}
          >
            Export Verified Shortlist
          </Button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300 ${
            notification.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {notification.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            )}
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="p-1 hover:opacity-75"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Pipeline Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Ranked Candidates</span>
          <span className="text-2xl font-bold text-[#011940]">
            {isLoadingCandidates ? "..." : processedCandidates.length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Shortlisted</span>
          <span className="text-2xl font-bold text-[#181818]">
            {isLoadingCandidates ? "..." : processedCandidates.filter((c) => c.status === "Shortlisted").length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Interview Scheduled</span>
          <span className="text-2xl font-bold text-emerald-700">
            {isLoadingCandidates ? "..." : processedCandidates.filter((c) => c.status === "Interview Scheduled").length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Avg Match Score</span>
          <span className="text-2xl font-bold text-[#011940]">
            {isLoadingCandidates ? "..." : `${avgMatchScore}%`}
          </span>
        </div>
      </div>

      {/* Active Drive Context Card (when specific drive is selected) */}
      {activeJob && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-[#011940] to-[#072658] text-white shadow-md border border-[#0f2d5c] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={
                activeJob.logo ||
                activeJob.company_logo_url ||
                "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&auto=format&fit=crop&q=80"
              }
              alt={activeJob.company}
              className="w-12 h-12 rounded-2xl object-cover ring-2 ring-white/20 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#FBB72E] uppercase tracking-wider">
                  Target Recruitment Drive
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white border border-white/20">
                  {activeJob.category || "General"}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {activeJob.title} • <span className="text-slate-300 font-medium">{activeJob.company}</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {activeJob.location} • <strong className="text-white">{activeJob.salary || activeJob.salary_range}</strong> • Min CGPA:{" "}
                <strong className="text-[#FBB72E]">{activeJob.minCgpa ?? activeJob.min_cgpa ?? "7.0"}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300">Target Skills:</span>
            {(activeJob.skillsRequired || activeJob.skills_required || []).slice(0, 4).map((skill, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 rounded-md bg-white/10 text-white text-[11px] border border-white/15"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Filter and Sorting Controls Row */}
      <div className="p-5 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 1. Target Job Filter */}
          <div>
            <label className="text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#011940]" />
              Filter by Job Drive
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => handleJobSelectChange(e.target.value)}
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-medium focus:outline-none focus:ring-2 focus:ring-[#011940]"
            >
              <option value="all">All Campus Job Drives ({jobs.length} drives)</option>
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.company})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Search Candidate */}
          <div>
            <label className="text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#64748B]" />
              Search Candidates
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, dept, or skill..."
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-3 pr-8 py-2 text-xs text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* 3. Status Filter & Score Filter */}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1">
                <Filter className="w-3 h-3 text-[#64748B]" />
                Status
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-2 py-2 text-xs text-[#181818] font-medium focus:outline-none focus:ring-2 focus:ring-[#011940]"
              >
                <option value="All">All Statuses</option>
                <option value="Shortlisted">Shortlisted</option>
                <option value="Interview Scheduled">Interview</option>
                <option value="Selected">Selected</option>
                <option value="Under Review">Under Review</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1">
                <Award className="w-3 h-3 text-[#64748B]" />
                Min Score
              </label>
              <select
                value={scoreFilter}
                onChange={(e) => setScoreFilter(e.target.value)}
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-2 py-2 text-xs text-[#181818] font-medium focus:outline-none focus:ring-2 focus:ring-[#011940]"
              >
                <option value="All">All Scores</option>
                <option value="90">90%+ Match</option>
                <option value="85">85%+ Match</option>
                <option value="80">80%+ Match</option>
              </select>
            </div>
          </div>

          {/* 4. Sorting Control */}
          <div>
            <label className="text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1.5">
              <ArrowUpDown className="w-3.5 h-3.5 text-[#011940]" />
              Sort Leaderboard
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-semibold focus:outline-none focus:ring-2 focus:ring-[#011940]"
            >
              <option value="score-desc">Match Score: High to Low</option>
              <option value="score-asc">Match Score: Low to High</option>
              <option value="cgpa-desc">CGPA: High to Low</option>
              <option value="name-asc">Candidate Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Results summary bar */}
        <div className="flex items-center justify-between text-xs text-[#64748B] pt-2 border-t border-[#E2E8F0]">
          <span>
            Displaying <strong className="text-[#011940]">{processedCandidates.length}</strong> ranked candidates
            {activeJob && (
              <span>
                {" "}for <strong className="text-[#011940]">{activeJob.title}</strong>
              </span>
            )}
          </span>

          {(searchQuery || statusFilter !== "All" || scoreFilter !== "All" || selectedJobId !== "all") && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-[#011940] font-bold hover:underline"
            >
              Reset all filters
            </button>
          )}
        </div>
      </div>

      {/* Candidate Rankings Leaderboard */}
      <div className="rounded-3xl bg-white border border-[#E2E8F0] shadow-sm overflow-hidden">
        {isLoadingCandidates ? (
          <div className="p-12 text-center space-y-3">
            <RefreshCw className="w-8 h-8 text-[#011940] animate-spin mx-auto" />
            <h3 className="text-base font-bold text-[#011940]">Loading candidate leaderboard...</h3>
            <p className="text-xs text-[#64748B]">Querying verified student applications and semantic match scores.</p>
          </div>
        ) : loadError ? (
          <div className="p-12 text-center space-y-4 bg-rose-50/40">
            <AlertCircle className="w-10 h-10 text-rose-600 mx-auto" />
            <div>
              <h3 className="text-base font-bold text-rose-950">Failed to load candidate rankings</h3>
              <p className="text-xs text-rose-700 max-w-md mx-auto mt-1">{loadError}</p>
            </div>
            <Button variant="outline" size="sm" onClick={fetchRankings}>
              Try Again
            </Button>
          </div>
        ) : processedCandidates.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#011940]/5 border border-[#011940]/10 flex items-center justify-center mx-auto text-[#011940]">
              <Users className="w-8 h-8 text-[#64748B]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#011940]">No candidate records found</h3>
              <p className="text-xs text-[#64748B] max-w-md mx-auto mt-1">
                {selectedJobId !== "all"
                  ? "No student applications have been submitted for this campus placement drive yet."
                  : "There are currently no candidate records meeting your search query, minimum score threshold, or status criteria."}
              </p>
            </div>
            {(searchQuery || statusFilter !== "All" || scoreFilter !== "All" || selectedJobId !== "all") && (
              <Button variant="outline" size="sm" onClick={resetFilters}>
                Clear Filters & Show All
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {processedCandidates.map((candidate, idx) => {
              const targetSkills = activeJob ? (activeJob.skillsRequired || activeJob.skills_required || []) : [];
              const minCutoff = activeJob ? parseFloat(activeJob.minCgpa ?? activeJob.min_cgpa ?? 0) : 0;
              const isBelowCgpa = activeJob && candidate.cgpa && candidate.cgpa < minCutoff;
              const isUpdating = updatingAppId === (candidate.application_id || candidate.id);

              return (
                <div
                  key={candidate.id}
                  className="p-5 sm:p-6 hover:bg-[#F5F7FB]/70 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 group"
                >
                  {/* Rank and Profile Info */}
                  <div className="flex items-start sm:items-center gap-4">
                    {/* Rank Badge */}
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center font-extrabold text-sm shrink-0 shadow-xs ${
                        idx === 0
                          ? "bg-[#FBB72E] text-[#181818] ring-2 ring-[#FBB72E]/50"
                          : idx === 1
                          ? "bg-slate-200 text-[#011940]"
                          : idx === 2
                          ? "bg-amber-100 text-amber-900"
                          : "bg-[#011940] text-white"
                      }`}
                    >
                      #{idx + 1}
                    </div>

                    <img
                      src={
                        candidate.avatar ||
                        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80"
                      }
                      alt={candidate.name}
                      className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#E2E8F0] shrink-0"
                    />

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#181818] group-hover:text-[#011940] transition-colors">
                          {candidate.name}
                        </h3>
                        {candidate.cgpa && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#011940]/10 text-[#011940] font-bold">
                            CGPA: {candidate.cgpa}
                          </span>
                        )}
                        {isBelowCgpa && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Below {minCutoff} Cutoff
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#64748B]">
                        <span className="font-semibold text-[#011940]">{candidate.department}</span> •{" "}
                        <span className="text-slate-500">{candidate.email}</span>
                      </p>

                      <p className="text-xs text-[#64748B]">
                        Applied for: <strong className="text-[#181818]">{candidate.targetJob || "Campus Drive"}</strong>
                        {candidate.appliedDate && <span> • Applied on {candidate.appliedDate}</span>}
                      </p>

                      {/* Skills Chips */}
                      {Array.isArray(candidate.skills) && candidate.skills.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1.5">
                          {candidate.skills.slice(0, 6).map((skill, sIdx) => {
                            const isSkillMatched = targetSkills.some(
                              (ts) => ts.toLowerCase() === skill.toLowerCase()
                            );
                            return (
                              <span
                                key={sIdx}
                                className={`text-[10px] px-2 py-0.5 rounded-md font-medium border ${
                                  isSkillMatched
                                    ? "bg-emerald-50 text-emerald-800 border-emerald-300 font-semibold"
                                    : "bg-[#F5F7FB] text-[#181818] border-[#E2E8F0]"
                                }`}
                              >
                                {skill}
                                {isSkillMatched && " ✓"}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Match Score, Status Selector & Actions */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 w-full lg:w-auto justify-between lg:justify-end pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E2E8F0]">
                    {/* Match Score Gauge */}
                    <div className="text-left sm:text-right">
                      <span className="text-[11px] text-[#64748B] block font-medium">Vector Match</span>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-[#011940]">
                          {(candidate.matchScore ?? candidate.match_score) !== null
                            ? `${candidate.matchScore ?? candidate.match_score}%`
                            : "N/A"}
                        </span>
                        {(candidate.matchScore ?? candidate.match_score) !== null && (
                          <div className="w-12 bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden hidden sm:block">
                            <div
                              className="bg-[#FBB72E] h-2 rounded-full"
                              style={{ width: `${candidate.matchScore ?? candidate.match_score}%` }}
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Status Changer Dropdown */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#64748B] block font-medium">Pipeline Status</span>
                      <div className="flex items-center gap-1.5">
                        <select
                          disabled={isUpdating}
                          value={candidate.status}
                          onChange={(e) => handleStatusChange(candidate, e.target.value)}
                          className={`text-xs font-semibold px-3 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#011940] cursor-pointer disabled:opacity-50 ${getStatusBadge(
                            candidate.status
                          )}`}
                        >
                          <option value="Under Review">Under Review</option>
                          <option value="Shortlisted">Shortlisted</option>
                          <option value="Interview Scheduled">Interview Scheduled</option>
                          <option value="Selected">Selected</option>
                          <option value="Rejected">Rejected</option>
                        </select>
                        {isUpdating && (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#011940]" />
                        )}
                      </div>
                    </div>

                    {/* Full Audit Action Button */}
                    <div className="pt-3 sm:pt-0">
                      <Link
                        to={`/placement/match-results?job=${
                          candidate.job_id || (activeJob ? activeJob.id : "")
                        }&candidate=${candidate.student_id || candidate.id}`}
                      >
                        <Button variant="outline" size="sm" icon={Target}>
                          Audit Match
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default CandidateRankings;
