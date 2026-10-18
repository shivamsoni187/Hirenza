import { useState, useMemo } from "react";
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
} from "lucide-react";
import Button from "../components/Button";
import { mockCandidates, mockJobs } from "../data/mockData";

export function CandidateRankings() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get("job") || "all";

  // State management
  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [candidates, setCandidates] = useState(mockCandidates);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [scoreFilter, setScoreFilter] = useState("All");
  const [sortBy, setSortBy] = useState("score-desc");
  const [notification, setNotification] = useState("");

  // Get current active job (if specific job is selected)
  const activeJob = useMemo(() => {
    if (selectedJobId === "all") return null;
    return mockJobs.find((j) => j.id === selectedJobId) || null;
  }, [selectedJobId]);

  // Handle status updates
  const handleStatusChange = (candId, newStatus) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candId ? { ...c, status: newStatus } : c))
    );
    const candidateName = candidates.find((c) => c.id === candId)?.name || "Candidate";
    setNotification(`Status for ${candidateName} updated to "${newStatus}"`);
    setTimeout(() => setNotification(""), 3500);
  };

  // Filter and sort candidates
  const processedCandidates = useMemo(() => {
    let result = [...candidates];

    // 1. Job filter
    if (selectedJobId !== "all" && activeJob) {
      result = result.filter(
        (c) =>
          c.targetJob.toLowerCase().includes(activeJob.title.toLowerCase()) ||
          activeJob.title.toLowerCase().includes(c.targetJob.toLowerCase())
      );
    }

    // 2. Search filter (Name, Department, Email, Skills)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.department.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    // 3. Status filter
    if (statusFilter !== "All") {
      result = result.filter((c) => c.status === statusFilter);
    }

    // 4. Score filter (min match score)
    if (scoreFilter !== "All") {
      const minScore = parseInt(scoreFilter, 10);
      result = result.filter((c) => c.matchScore >= minScore);
    }

    // 5. Sorting (default highest score to lowest)
    result.sort((a, b) => {
      if (sortBy === "score-desc") return b.matchScore - a.matchScore;
      if (sortBy === "score-asc") return a.matchScore - b.matchScore;
      if (sortBy === "cgpa-desc") return b.cgpa - a.cgpa;
      if (sortBy === "name-asc") return a.name.localeCompare(b.name);
      return 0;
    });

    return result;
  }, [candidates, selectedJobId, activeJob, searchQuery, statusFilter, scoreFilter, sortBy]);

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
    const headers = ["Candidate Name", "CGPA", "Match Score"];

    const rows = processedCandidates.map((c) => [
      escapeCSV(c.name),
      escapeCSV(c.cgpa),
      escapeCSV(c.matchScore),
    ]);

    const csvContent = [headers.map(escapeCSV).join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `Placera_Shortlist_${activeJob ? activeJob.title.replace(/\s+/g, "_") : "All_Drives"}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setNotification(`Exported ${processedCandidates.length} candidate records to CSV.`);
    setTimeout(() => setNotification(""), 3500);
  };

  const resetFilters = () => {
    setSelectedJobId("all");
    setSearchQuery("");
    setStatusFilter("All");
    setScoreFilter("All");
    setSortBy("score-desc");
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Interview Scheduled":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Shortlisted":
        return "bg-[#FBB72E]/15 text-[#181818] border-[#FBB72E]/40";
      case "Rejected":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Under Review":
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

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

        <Button variant="secondary" icon={Download} onClick={handleExportCSV}>
          Export Verified Shortlist
        </Button>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="font-semibold">{notification}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification("")}
            className="text-emerald-600 hover:text-emerald-800 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Pipeline Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Ranked Candidates</span>
          <span className="text-2xl font-bold text-[#011940]">{processedCandidates.length}</span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Shortlisted</span>
          <span className="text-2xl font-bold text-[#181818]">
            {processedCandidates.filter((c) => c.status === "Shortlisted").length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Interview Scheduled</span>
          <span className="text-2xl font-bold text-emerald-700">
            {processedCandidates.filter((c) => c.status === "Interview Scheduled").length}
          </span>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm">
          <span className="text-xs text-[#64748B] block font-medium">Avg Match Score</span>
          <span className="text-2xl font-bold text-[#011940]">
            {processedCandidates.length > 0
              ? `${Math.round(
                  processedCandidates.reduce((acc, c) => acc + c.matchScore, 0) /
                    processedCandidates.length
                )}%`
              : "0%"}
          </span>
        </div>
      </div>

      {/* Active Drive Context Card (when specific drive is selected) */}
      {activeJob && (
        <div className="p-5 rounded-3xl bg-gradient-to-r from-[#011940] to-[#072658] text-white shadow-md border border-[#0f2d5c] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={activeJob.logo}
              alt={activeJob.company}
              className="w-12 h-12 rounded-2xl object-cover ring-2 ring-white/20 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#FBB72E] uppercase tracking-wider">
                  Target Recruitment Drive
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white border border-white/20">
                  {activeJob.category}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white mt-0.5">
                {activeJob.title} • <span className="text-slate-300 font-medium">{activeJob.company}</span>
              </h3>
              <p className="text-xs text-slate-300 mt-0.5">
                {activeJob.location} • <strong className="text-white">{activeJob.salary}</strong> • Min CGPA:{" "}
                <strong className="text-[#FBB72E]">{activeJob.minCgpa}</strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-300">Target Skills:</span>
            {activeJob.skillsRequired.slice(0, 4).map((skill, idx) => (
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
            <label className="block text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-[#011940]" />
              Filter by Job Drive
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-medium focus:outline-none focus:ring-2 focus:ring-[#011940]"
            >
              <option value="all">All Campus Job Drives</option>
              {mockJobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.company})
                </option>
              ))}
            </select>
          </div>

          {/* 2. Search Candidate */}
          <div>
            <label className="block text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-[#64748B]" />
              Search Candidates
            </label>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Name, dept, or skill..."
                className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-3 pr-3 py-2 text-xs text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940]"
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
              <label className="block text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1">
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
                <option value="Under Review">Under Review</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1">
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
            <label className="block text-xs font-semibold text-[#181818] mb-1 flex items-center gap-1.5">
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
        {processedCandidates.length === 0 ? (
          /* Empty State */
          <div className="p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-[#011940]/5 border border-[#011940]/10 flex items-center justify-center mx-auto text-[#011940]">
              <Users className="w-8 h-8 text-[#64748B]" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#011940]">No candidates match the selected filters</h3>
              <p className="text-xs text-[#64748B] max-w-md mx-auto mt-1">
                There are currently no candidate records meeting your search query, minimum score threshold, or status criteria.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={resetFilters}>
              Clear Filters & Show All Candidates
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {processedCandidates.map((candidate, idx) => {
              // Check if candidate matches target drive required skills
              const targetSkills = activeJob ? activeJob.skillsRequired : [];
              const isBelowCgpa = activeJob && candidate.cgpa < activeJob.minCgpa;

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
                      src={candidate.avatar}
                      alt={candidate.name}
                      className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#E2E8F0] shrink-0"
                    />

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#181818] group-hover:text-[#011940] transition-colors">
                          {candidate.name}
                        </h3>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#011940]/10 text-[#011940] font-bold">
                          CGPA: {candidate.cgpa}
                        </span>
                        {isBelowCgpa && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold flex items-center gap-1">
                            <AlertCircle className="w-3 h-3" />
                            Below {activeJob.minCgpa} Cutoff
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-[#64748B]">
                        <span className="font-semibold text-[#011940]">{candidate.department}</span> •{" "}
                        <span className="text-slate-500">{candidate.email}</span>
                      </p>

                      <p className="text-xs text-[#64748B]">
                        Applied for: <strong className="text-[#181818]">{candidate.targetJob}</strong> •{" "}
                        <span>Applied on {candidate.appliedDate}</span>
                      </p>

                      {/* Skills Chips (Highlighted if matching target drive) */}
                      <div className="flex flex-wrap gap-1.5 pt-1.5">
                        {candidate.skills.map((skill, sIdx) => {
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
                    </div>
                  </div>

                  {/* Match Score, Status Selector & Actions */}
                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-5 w-full lg:w-auto justify-between lg:justify-end pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E2E8F0]">
                    {/* Match Score Gauge */}
                    <div className="text-left sm:text-right">
                      <span className="text-[11px] text-[#64748B] block font-medium">Vector Match</span>
                      <div className="flex items-center gap-2">
                        <span className="text-2xl font-black text-[#011940]">
                          {candidate.matchScore}%
                        </span>
                        <div className="w-12 bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden hidden sm:block">
                          <div
                            className="bg-[#FBB72E] h-2 rounded-full"
                            style={{ width: `${candidate.matchScore}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Status Changer Dropdown */}
                    <div className="space-y-1">
                      <span className="text-[10px] text-[#64748B] block font-medium">Pipeline Status</span>
                      <select
                        value={candidate.status}
                        onChange={(e) => handleStatusChange(candidate.id, e.target.value)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#011940] cursor-pointer ${getStatusBadge(
                          candidate.status
                        )}`}
                      >
                        <option value="Under Review">Under Review</option>
                        <option value="Shortlisted">Shortlisted</option>
                        <option value="Interview Scheduled">Interview Scheduled</option>
                        <option value="Rejected">Rejected</option>
                      </select>
                    </div>

                    {/* Full Audit Action Button */}
                    <div className="pt-3 sm:pt-0">
                      <Link
                        to={`/placement/match-results?job=${
                          activeJob ? activeJob.id : "job_01"
                        }&candidate=${candidate.id}`}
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

