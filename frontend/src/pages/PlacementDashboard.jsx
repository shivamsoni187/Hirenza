import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  Users,
  PlusCircle,
  ArrowRight,
  Sparkles,
  BarChart3,
  TrendingUp,
  Building2,
  Award,
  Clock,
  CheckCircle2,
  Calendar,
  ChevronRight,
  GraduationCap,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  Loader2,
  Filter,
} from "lucide-react";
import Button from "../components/Button";
import { api } from "../services/api";
import {
  mockOfficerUser,
} from "../data/mockData";

export function PlacementDashboard() {
  const [stats, setStats] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState(null);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [candidatesError, setCandidatesError] = useState(null);

  // Cohort & Department query filter states
  const [cohortYear, setCohortYear] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("All");

  const officer = api.auth.getCurrentUser() || mockOfficerUser;

  // Local filter states for interactive exploration
  const [jobFilter, setJobFilter] = useState("All");

  const loadStatsOnly = async (year = cohortYear, dept = departmentFilter) => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.analytics.getPlacementStats({
        graduation_year: year ? parseInt(year, 10) : undefined,
        department: dept !== "All" ? dept : undefined,
      });
      setStats(data);
    } catch (err) {
      console.error("Failed to load placement statistics:", err);
      setError(err?.message || "Failed to load placement statistics. Please check your network and privileges.");
    } finally {
      setLoading(false);
    }
  };

  const loadDashboardData = async (filterYear = cohortYear, filterDept = departmentFilter) => {
    setLoading(true);
    setError(null);
    setJobsLoading(true);
    setJobsError(null);
    setCandidatesLoading(true);
    setCandidatesError(null);

    const [statsRes, jobsRes, candidatesRes, activitiesRes] = await Promise.allSettled([
      api.analytics.getPlacementStats({
        graduation_year: filterYear ? parseInt(filterYear, 10) : undefined,
        department: filterDept && filterDept !== "All" ? filterDept : undefined,
      }),
      api.jobs.getAll({}, { throwOnError: true }),
      api.candidates.getRankings('all', { throwOnError: true }),
      api.analytics.getRecentActivity(),
    ]);

    if (statsRes.status === 'fulfilled') {
      setStats(statsRes.value);
    } else {
      console.error("Failed to load placement statistics:", statsRes.reason);
      setError(statsRes.reason?.message || "Failed to load placement statistics. Please check your network and privileges.");
    }
    setLoading(false);

    if (jobsRes.status === 'fulfilled') {
      setJobs(jobsRes.value || []);
    } else {
      console.error("Failed to load campus drives:", jobsRes.reason);
      setJobsError(jobsRes.reason?.message || "Failed to load campus drives.");
      setJobs([]);
    }
    setJobsLoading(false);

    if (candidatesRes.status === 'fulfilled') {
      setCandidates(candidatesRes.value || []);
    } else {
      console.error("Failed to load candidate rankings:", candidatesRes.reason);
      setCandidatesError(candidatesRes.reason?.message || "Failed to load candidate rankings.");
      setCandidates([]);
    }
    setCandidatesLoading(false);

    if (activitiesRes.status === 'fulfilled' && Array.isArray(activitiesRes.value)) {
      setRecentActivities(activitiesRes.value);
    } else if (activitiesRes.status === 'rejected') {
      console.warn("Could not load live placement activity:", activitiesRes.reason);
    }
  };

  const handleRetry = () => {
    loadDashboardData();
  };

  // Initial load
  useEffect(() => {
    let isMounted = true;

    async function initDashboard() {
      const [statsRes, jobsRes, candidatesRes, activitiesRes] = await Promise.allSettled([
        api.analytics.getPlacementStats(),
        api.jobs.getAll({}, { throwOnError: true }),
        api.candidates.getRankings('all', { throwOnError: true }),
        api.analytics.getRecentActivity(),
      ]);

      if (!isMounted) return;

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value);
      } else {
        console.error("Failed to load placement statistics:", statsRes.reason);
        setError(statsRes.reason?.message || "Failed to load placement statistics. Please check your network and privileges.");
      }
      setLoading(false);

      if (jobsRes.status === 'fulfilled') {
        setJobs(jobsRes.value || []);
      } else {
        console.error("Failed to load campus drives:", jobsRes.reason);
        setJobsError(jobsRes.reason?.message || "Failed to load campus drives.");
        setJobs([]);
      }
      setJobsLoading(false);

      if (candidatesRes.status === 'fulfilled') {
        setCandidates(candidatesRes.value || []);
      } else {
        console.error("Failed to load candidate rankings:", candidatesRes.reason);
        setCandidatesError(candidatesRes.reason?.message || "Failed to load candidate rankings.");
        setCandidates([]);
      }
      setCandidatesLoading(false);

      if (activitiesRes.status === 'fulfilled' && Array.isArray(activitiesRes.value)) {
        setRecentActivities(activitiesRes.value);
      } else if (activitiesRes.status === 'rejected') {
        console.warn("Could not load live placement activity:", activitiesRes.reason);
      }
    }

    initDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  // Re-fetch stats when cohort or department filter changes
  const handleCohortChange = (year) => {
    setCohortYear(year);
    loadStatsOnly(year, departmentFilter);
  };

  const handleDepartmentChange = (dept) => {
    setDepartmentFilter(dept);
    loadStatsOnly(cohortYear, dept);
  };

  const handleResetFilters = () => {
    setCohortYear("");
    setDepartmentFilter("All");
    loadStatsOnly("", "All");
  };

  // Filter active jobs based on selected status filter
  const displayedJobs = (jobs || []).filter((job) => {
    if (jobFilter === "All") return true;
    return (job.status || "").toLowerCase() === jobFilter.toLowerCase();
  });

  // Top candidates ranked by matchScore
  const topCandidates = [...(candidates || [])]
    .sort((a, b) => (b.matchScore ?? b.match_score ?? 0) - (a.matchScore ?? a.match_score ?? 0))
    .slice(0, 4);

  const formatActivityTime = (timestamp, appliedDate) => {
    if (timestamp) {
      try {
        const d = new Date(timestamp);
        if (!isNaN(d.getTime())) {
          return d.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
        }
      } catch {
        // fallback
      }
    }
    return appliedDate || "Recent";
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case "Interview Scheduled":
      case "INTERVIEW_SCHEDULED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Selected":
      case "SELECTED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "Shortlisted":
      case "SHORTLISTED":
        return "bg-[#FBB72E]/15 text-[#181818] border-[#FBB72E]/40";
      case "Rejected":
      case "REJECTED":
        return "bg-rose-50 text-rose-700 border-rose-200";
      case "Under Review":
      case "UNDER_REVIEW":
      case "APPLIED":
      default:
        return "bg-slate-100 text-[#64748B] border-[#E2E8F0]";
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Placement Officer Welcome & Hub Header */}
      <div className="bg-gradient-to-r from-[#011940] to-[#072658] rounded-3xl p-6 sm:p-8 text-white shadow-lg border border-[#0f2d5c] relative overflow-hidden">
        {/* Subtle background decoration */}
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-[#FBB72E]/10 to-transparent pointer-events-none" />

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative z-10">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-[#FBB72E] text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Campus Placement Operations & Analytics</span>
              <span className="text-white/40">•</span>
              <span className="text-white">{cohortYear ? `Batch of ${cohortYear}` : "All Batches"}</span>
              {departmentFilter !== "All" && (
                <>
                  <span className="text-white/40">•</span>
                  <span className="text-white">{departmentFilter}</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">
              Welcome back, {officer?.name ? officer.name.split(" ")[0] : "Placement"} {officer?.name ? (officer.name.split(" ")[1] || "") : "Officer"}
            </h1>

            <p className="text-sm text-slate-300 max-w-2xl leading-relaxed">
              {officer?.title || "Head of Placement Operations"} • {officer?.department || "Corporate Relations & Placement Cell"}, {officer?.college || "National Institute of Technology"}.
              Monitor active campus recruitment drives, department CTC benchmarks, and AI-ranked talent pipelines.
            </p>
          </div>

          {/* Quick Action CTAs */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <Link to="/placement/jobs">
              <Button variant="primary" icon={PlusCircle}>
                Manage Job Drives
              </Button>
            </Link>
            <Link to="/placement/rankings">
              <Button variant="secondary" icon={Users} className="border-white/20 bg-white/10 hover:bg-white/20 text-white">
                Candidate Rankings
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick Highlights Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10 text-xs">
          <div>
            <span className="text-slate-400 block">Total Registered</span>
            <span className="font-bold text-white text-base sm:text-lg">
              {stats ? `${stats.registeredStudents} Students` : "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Offers Issued</span>
            <span className="font-bold text-[#FBB72E] text-base sm:text-lg">
              {stats ? `${stats.offersMade} Offers` : "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Active Drives</span>
            <span className="font-bold text-white text-base sm:text-lg">
              {stats ? `${stats.activeDrives} Drives` : "—"}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block">Partner Companies</span>
            <span className="font-bold text-white text-base sm:text-lg">
              {stats ? `${stats.partnerCompanies} Recruiters` : "—"}
            </span>
          </div>
        </div>
      </div>

      {/* Cohort & Department Analytics Filter Toolbar */}
      <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs font-bold text-[#011940]">
          <Filter className="w-4 h-4 text-[#011940]" />
          <span>Analytics Filter:</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          {/* Cohort Graduation Year Select */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748B] font-medium hidden md:inline">Batch:</span>
            <select
              value={cohortYear}
              onChange={(e) => handleCohortChange(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] text-xs font-semibold text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]/20"
            >
              <option value="">All Batches</option>
              <option value="2024">Batch 2024</option>
              <option value="2025">Batch 2025</option>
              <option value="2026">Batch 2026</option>
              <option value="2027">Batch 2027</option>
              <option value="2028">Batch 2028</option>
            </select>
          </div>

          {/* Department Select */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#64748B] font-medium hidden md:inline">Department:</span>
            <select
              value={departmentFilter}
              onChange={(e) => handleDepartmentChange(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-[#E2E8F0] bg-[#F5F7FB] text-xs font-semibold text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]/20"
            >
              <option value="All">All Departments</option>
              <option value="Computer Science">Computer Science</option>
              <option value="Electronics">Electronics</option>
              <option value="Information Technology">Information Technology</option>
              <option value="Mechanical Engineering">Mechanical Engineering</option>
              <option value="Civil Engineering">Civil Engineering</option>
            </select>
          </div>

          {/* Reset Filters button if any active */}
          {(cohortYear || departmentFilter !== "All") && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-xs text-rose-600 hover:text-rose-700 font-semibold px-2.5 py-1 rounded-lg hover:bg-rose-50 transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Loading State Skeleton Banner */}
      {loading && !stats && (
        <div className="p-12 text-center bg-white rounded-3xl border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#011940]/10 text-[#011940] flex items-center justify-center mx-auto animate-spin">
            <Loader2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#011940]">Loading Placement Operations & Analytics...</h3>
            <p className="text-xs text-[#64748B] mt-1">
              Aggregating live student registrations, company drives, and verified placement package metrics.
            </p>
          </div>
        </div>
      )}

      {/* Primary Error State with Retry Button */}
      {error && !stats && (
        <div className="p-8 bg-rose-50 border border-rose-200 rounded-3xl space-y-4 text-center">
          <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="max-w-md mx-auto space-y-1">
            <h3 className="text-base font-bold text-rose-900">Failed to Load Placement Analytics</h3>
            <p className="text-xs text-rose-700">{error}</p>
          </div>
          <Button
            variant="primary"
            size="sm"
            icon={RefreshCw}
            onClick={handleRetry}
            className="mx-auto bg-rose-600 hover:bg-rose-700 text-white"
          >
            Retry Connection
          </Button>
        </div>
      )}

      {/* Refresh Warning Banner when stale stats exist */}
      {error && stats && (
        <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between text-xs text-amber-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Could not refresh live statistics: {error}</span>
          </div>
          <button
            type="button"
            onClick={handleRetry}
            className="font-bold underline hover:text-amber-950"
          >
            Retry
          </button>
        </div>
      )}

      {/* Main Stats and Visuals (Rendered when stats are loaded) */}
      {stats && (
        <>
          {/* KPI Stats Ribbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Placement Rate Card */}
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-3 hover:border-[#CBD5E1] transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Placement Rate</span>
                <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#011940]">{stats.placementRate}%</p>
                <div className="flex items-center gap-1.5 mt-1 text-xs">
                  <span className="font-bold text-emerald-700">{stats.placedStudents} Placed</span>
                  <span className="text-[#64748B]">of {stats.registeredStudents} registered</span>
                </div>
              </div>
              {/* Progress Bar */}
              <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(stats.placementRate || 0, 100)}%` }}
                />
              </div>
            </div>

            {/* Average Package Card */}
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-3 hover:border-[#CBD5E1] transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Average CTC</span>
                <div className="w-8 h-8 rounded-xl bg-[#011940]/10 text-[#011940] flex items-center justify-center">
                  <BarChart3 className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#011940]">{stats.averagePackage || "N/A"}</p>
                <p className="text-xs text-[#64748B] mt-1">
                  Median: <strong className="text-[#181818]">{stats.medianPackage || "N/A"}</strong>
                </p>
              </div>
              <p className="text-[11px] text-[#64748B] pt-1 border-t border-[#E2E8F0]">
                +18.4% growth compared to 2025 cohort
              </p>
            </div>

            {/* Highest Package Card */}
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-3 hover:border-[#CBD5E1] transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Highest Package</span>
                <div className="w-8 h-8 rounded-xl bg-[#FBB72E]/20 text-[#181818] flex items-center justify-center">
                  <Award className="w-4 h-4 text-[#011940]" />
                </div>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#011940]">{stats.highestPackage || "N/A"}</p>
                <p className="text-xs text-[#64748B] mt-1">NexusCloud & Google Campus Offers</p>
              </div>
              <p className="text-[11px] text-emerald-700 font-semibold pt-1 border-t border-[#E2E8F0]">
                International & Cloud Architecture roles
              </p>
            </div>

            {/* Recruiting Partners Card */}
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-3 hover:border-[#CBD5E1] transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Recruiting Partners</span>
                <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <Building2 className="w-4 h-4" />
                </div>
              </div>
              <div>
                <p className="text-3xl font-extrabold text-[#011940]">{stats.partnerCompanies}</p>
                <p className="text-xs text-[#64748B] mt-1">
                  <strong className="text-[#011940] font-bold">{stats.offersMade}</strong> Total Offers Distributed
                </p>
              </div>
              <p className="text-[11px] text-[#64748B] pt-1 border-t border-[#E2E8F0]">
                Average {stats.placedStudents > 0 ? (stats.offersMade / stats.placedStudents).toFixed(2) : "0.00"} offers per placed candidate
              </p>
            </div>
          </div>

          {/* Main Grid: Left Column (Department Stats + Active Drives + Activity) | Right Column (Leaderboard + Officer Details) */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column (2 cols) */}
            <div className="lg:col-span-2 space-y-8">
              {/* Department Placement Breakdown */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-[#011940]" />
                      Branch Placement & Salary Benchmarks
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Comparative analysis of placement completion rate and average CTC across disciplines.
                    </p>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-[#011940]/10 text-[#011940] font-bold hidden sm:inline-block">
                    Class of 2026
                  </span>
                </div>

                <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-5">
                  {stats.departmentBreakdown && stats.departmentBreakdown.length > 0 ? (
                    stats.departmentBreakdown.map((dept, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                          <span className="font-bold text-[#181818]">{dept.dept}</span>
                          <div className="flex items-center gap-4 text-[#64748B]">
                            <span>
                              Avg CTC:{" "}
                              <strong className="text-[#011940] font-bold">
                                {dept.avgLpa != null ? `₹${dept.avgLpa} LPA` : "N/A"}
                              </strong>
                            </span>
                            <span>
                              Placed: <strong className="text-[#181818]">{dept.placed}/{dept.total}</strong>
                            </span>
                            <span className="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                              {dept.rate}%
                            </span>
                          </div>
                        </div>
                        <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2.5 overflow-hidden flex">
                          <div
                            className="bg-[#011940] h-2.5 rounded-full transition-all duration-500"
                            style={{ width: `${Math.min(dept.rate || 0, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 space-y-2">
                      <BarChart3 className="w-8 h-8 text-[#64748B]/40 mx-auto" />
                      <p className="text-sm font-semibold text-[#181818]">No Department Records Available</p>
                      <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                        No registered student disciplines or placement offers have been recorded for this batch yet.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Active Campus Drives Overview with Filter */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
                      <Briefcase className="w-5 h-5 text-[#011940]" />
                      Campus Recruitment Drives Overview
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Currently open corporate drives and candidate application counts.
                    </p>
                  </div>

                  {/* Status Filter Tabs */}
                  <div className="flex items-center gap-1.5 bg-[#F5F7FB] p-1 rounded-xl border border-[#E2E8F0]">
                    {["All", "Active", "Reviewing"].map((status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setJobFilter(status)}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                          jobFilter === status
                            ? "bg-[#011940] text-white shadow-sm"
                            : "text-[#64748B] hover:text-[#181818]"
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {jobsLoading ? (
                    <div className="p-8 text-center bg-white rounded-2xl border border-[#E2E8F0] shadow-sm space-y-2">
                      <Loader2 className="w-6 h-6 animate-spin text-[#011940] mx-auto" />
                      <p className="text-xs text-[#64748B]">Loading campus placement drives...</p>
                    </div>
                  ) : jobsError ? (
                    <div className="p-6 text-center bg-rose-50 rounded-2xl border border-rose-200 space-y-2">
                      <AlertCircle className="w-5 h-5 text-rose-600 mx-auto" />
                      <p className="text-xs font-semibold text-rose-900">Failed to load placement drives</p>
                      <p className="text-[11px] text-rose-700">{jobsError}</p>
                    </div>
                  ) : displayedJobs.length === 0 ? (
                    <div className="p-8 text-center bg-white rounded-2xl border border-[#E2E8F0] shadow-sm space-y-2">
                      <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-[#011940]">No Campus Drives Found</p>
                      <p className="text-xs text-[#64748B]">
                        {jobFilter === "All"
                          ? "No placement drives have been published yet."
                          : `No placement drives matching status "${jobFilter}".`}
                      </p>
                      <div className="pt-2">
                        <Link to="/placement/jobs">
                          <Button variant="outline" size="sm" icon={PlusCircle}>
                            Create Placement Drive
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ) : (
                    displayedJobs.map((job) => (
                      <div
                        key={job.id}
                        className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:border-[#CBD5E1] transition-all flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-4">
                          <img
                            src={job.logo || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&auto=format&fit=crop&q=80"}
                            alt={job.company}
                            className="w-12 h-12 rounded-xl object-cover ring-1 ring-[#E2E8F0] shrink-0"
                          />
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h4 className="text-sm font-bold text-[#181818]">{job.title}</h4>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                                  (job.status || "").toLowerCase() === "active"
                                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                    : "bg-amber-50 text-amber-700 border-amber-200"
                                }`}
                              >
                                {job.status}
                              </span>
                              <span className="text-[10px] text-[#64748B] bg-[#F5F7FB] px-2 py-0.5 rounded-full border border-[#E2E8F0]">
                                Min CGPA: {job.minCgpa ?? "N/A"}
                              </span>
                            </div>
                            <p className="text-xs text-[#64748B]">
                              <strong className="text-[#011940] font-semibold">{job.company}</strong> • {job.location || "Pan-India"} •{" "}
                              <span className="font-semibold text-[#181818]">{job.salary || "Competitive"}</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end text-xs pt-2 md:pt-0 border-t md:border-t-0 border-[#E2E8F0]">
                          <div className="text-right">
                            <p className="text-[#64748B]">
                              Applied: <strong className="text-[#181818]">{job.applicantsCount ?? 0}</strong>
                            </p>
                            <p className="text-[#011940] font-semibold">
                              Shortlisted: <strong className="text-[#011940]">{job.shortlistedCount ?? 0}</strong>
                            </p>
                          </div>

                          <Link to={`/placement/rankings?job=${job.id}`}>
                            <Button variant="outline" size="sm" icon={ExternalLink} iconPosition="right">
                              Rankings
                            </Button>
                          </Link>
                        </div>
                      </div>
                    ))
                  )}

                  <div className="pt-2 text-center">
                    <Link to="/placement/jobs">
                      <Button variant="ghost" size="sm" icon={ArrowRight} iconPosition="right">
                        View and Manage All Drives
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>

              {/* Recent Placement Activity Timeline */}
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#011940]" />
                    Recent Placement Application Activity
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Real-time pipeline updates from student submissions and recruiter shortlist reviews.
                  </p>
                </div>
                {recentActivities && recentActivities.length > 0 ? (
                  <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm divide-y divide-[#E2E8F0]">
                    {recentActivities.map((act) => (
                      <div key={act.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={
                              act.avatar ||
                              `https://ui-avatars.com/api/?name=${encodeURIComponent(
                                act.name || "Candidate"
                              )}&background=011940&color=fff`
                            }
                            alt={act.name}
                            className="w-9 h-9 rounded-full object-cover ring-1 ring-[#E2E8F0] shrink-0"
                          />
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-[#181818]">{act.name}</span>
                              <span className="text-[10px] text-[#64748B]">• {act.department}</span>
                            </div>
                            <p className="text-xs text-[#64748B]">
                              Applied for <strong className="text-[#011940]">{act.targetJob}</strong>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(
                              act.status
                            )}`}
                          >
                            {act.status}
                          </span>
                          <span className="text-[10px] text-[#64748B] hidden sm:inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {formatActivityTime(act.timestamp, act.appliedDate)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-8 text-center rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-2">
                    <Clock className="w-8 h-8 text-[#64748B]/40 mx-auto" />
                    <p className="text-sm font-semibold text-[#181818]">No Recent Application Activity</p>
                    <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                      No candidate submissions or recruiter status updates have been recorded yet.
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: AI Candidate Leaderboard & Officer Info */}
            <div className="space-y-8">
              {/* Top AI Candidate Matches Card */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#011940]" />
                    Top AI Candidate Matches
                  </h2>
                  <Link to="/placement/rankings" className="text-xs text-[#011940] hover:underline font-bold">
                    All Candidates →
                  </Link>
                </div>

                <div className="p-5 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
                  <p className="text-xs text-[#64748B]">
                    High-confidence student profiles matched by multi-factor resume compatibility and CGPA.
                  </p>

                  {candidatesLoading ? (
                    <div className="p-6 text-center space-y-2 bg-[#F5F7FB] rounded-2xl border border-[#E2E8F0]">
                      <Loader2 className="w-5 h-5 animate-spin text-[#011940] mx-auto" />
                      <p className="text-xs text-[#64748B]">Analyzing candidate rankings...</p>
                    </div>
                  ) : candidatesError ? (
                    <div className="p-4 text-center space-y-1 bg-rose-50 rounded-2xl border border-rose-200">
                      <AlertCircle className="w-4 h-4 text-rose-600 mx-auto" />
                      <p className="text-xs font-semibold text-rose-900">Failed to load candidate rankings</p>
                      <p className="text-[11px] text-rose-700">{candidatesError}</p>
                    </div>
                  ) : topCandidates.length === 0 ? (
                    <div className="p-6 text-center space-y-2 bg-[#F5F7FB] rounded-2xl border border-[#E2E8F0]">
                      <Users className="w-6 h-6 text-slate-300 mx-auto" />
                      <p className="text-xs font-bold text-[#011940]">No Candidate Matches</p>
                      <p className="text-[11px] text-[#64748B]">
                        No student applications or AI match scores have been recorded yet.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {topCandidates.map((c) => (
                        <div
                          key={c.id}
                          className="p-3.5 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-2 hover:border-[#CBD5E1] transition-colors"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <img
                                src={c.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=80"}
                                alt={c.name}
                                className="w-8 h-8 rounded-full object-cover ring-1 ring-[#E2E8F0]"
                              />
                              <div>
                                <p className="text-xs font-bold text-[#181818]">{c.name}</p>
                                <p className="text-[10px] text-[#64748B]">{c.department}</p>
                              </div>
                            </div>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40">
                              {c.matchScore ?? c.match_score ?? 0}% Match
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-[11px] pt-1.5 border-t border-[#E2E8F0]">
                            <span className="text-[#64748B]">
                              CGPA: <strong className="text-[#181818]">{c.cgpa != null ? c.cgpa : "N/A"}</strong>
                            </span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getStatusBadge(c.status)}`}>
                              {c.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <Link to="/placement/rankings" className="block pt-2">
                    <Button variant="secondary" size="sm" fullWidth icon={ArrowRight} iconPosition="right">
                      Open Candidate Rankings
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Quick Cell Resources Card */}
              <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
                <h3 className="text-sm font-bold text-[#011940] flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#FBB72E]" />
                  Placement Cell Guidelines
                </h3>

                <div className="space-y-3 text-xs text-[#64748B]">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p>
                      <strong className="text-[#181818]">One-Student-One-Offer:</strong> Policy enforced after Tier-1 offer confirmation.
                    </p>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p>
                      <strong className="text-[#181818]">Automated Eligibility:</strong> Students below company min CGPA are filtered automatically.
                    </p>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <p>
                      <strong className="text-[#181818]">Shortlist Export:</strong> CSV export formats align with recruiter corporate portal schemas.
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E2E8F0]">
                  <Link to="/placement/jobs" className="text-xs text-[#011940] font-bold hover:underline flex items-center justify-between">
                    <span>Manage Drives & Eligibility Criteria</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default PlacementDashboard;
