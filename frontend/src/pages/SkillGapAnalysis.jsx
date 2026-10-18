import { useState, useEffect, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Compass,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  PlusCircle,
  Check,
  ChevronRight,
  TrendingUp,
  Sparkles,
  Layers,
  ShieldCheck,
  Award,
  Zap,
} from "lucide-react";
import Button from "../components/Button";
import { mockSkillGap, mockJobs } from "../data/mockData";
import { api } from "../services/api";

export function SkillGapAnalysis() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialJobId = searchParams.get("job") || "job_01";
  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [addedSkills, setAddedSkills] = useState({});
  const [priorityFilter, setPriorityFilter] = useState("All");

  // Keep state in sync with URL search params
  useEffect(() => {
    const jobParam = searchParams.get("job");
    if (jobParam && jobParam !== selectedJobId) {
      setSelectedJobId(jobParam);
    }
  }, [searchParams]);

  const handleJobChange = (newJobId) => {
    setSelectedJobId(newJobId);
    setSearchParams({ job: newJobId });
  };

  const selectedJob = mockJobs.find((j) => j.id === selectedJobId) || mockJobs[0];
  const currentRole = api.auth.getRole() || "student";

  const handleAddSkillToRoadmap = (skillName) => {
    setAddedSkills((prev) => ({ ...prev, [skillName]: true }));
  };

  // Filtered gap skills by priority
  const filteredGaps = useMemo(() => {
    if (priorityFilter === "All") return mockSkillGap.gapSkills;
    return mockSkillGap.gapSkills.filter(
      (gap) => gap.priority.toLowerCase() === priorityFilter.toLowerCase()
    );
  }, [priorityFilter]);

  const highPriorityCount = mockSkillGap.gapSkills.filter(
    (g) => g.priority === "High"
  ).length;

  return (
    // Fluid content container expanding up to 1536px to fix excessive desktop whitespace
    <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
      
      {/* Breadcrumb Navigation & Top Header */}
      <div className="space-y-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#011940] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <Link
            to={currentRole === "placement" ? "/placement/dashboard" : "/student/dashboard"}
            className="hover:text-[#011940] transition-colors"
          >
            {currentRole === "placement" ? "Placement Portal" : "Student Portal"}
          </Link>
          <ChevronRight className="w-3 h-3 text-slate-400" />
          <span className="font-semibold text-[#011940]">Skill Gap Matrix</span>
        </nav>

        {/* Header Title & Target Job Selector */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold">
              <Compass className="w-3.5 h-3.5 text-[#FBB72E]" />
              <span>AI Diagnostic Engine</span>
              <span className="w-1 h-1 rounded-full bg-[#FBB72E]" />
              <span className="text-[#64748B] font-normal">Live Campus Recruitment Benchmarks</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940] tracking-tight">
              Skill Gap Matrix & Diagnostics
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] max-w-3xl leading-relaxed">
              Compare your active resume profile against live campus recruitment requirements to identify high-impact learning targets.
            </p>
          </div>

          {/* Target Job Switcher Control */}
          <div className="flex items-center gap-2.5">
            <div className="w-full sm:w-auto relative flex items-center bg-white border border-[#E2E8F0] shadow-xs rounded-xl px-3 py-2">
              <Briefcase className="w-4 h-4 text-[#011940] shrink-0 mr-2" />
              <select
                aria-label="Select Target Role Benchmark"
                value={selectedJobId}
                onChange={(e) => handleJobChange(e.target.value)}
                className="w-full sm:w-56 md:w-64 bg-transparent text-xs sm:text-sm text-[#181818] font-semibold focus:outline-hidden cursor-pointer truncate"
              >
                {mockJobs.map((job) => (
                  <option key={job.id} value={job.id} className="text-[#181818]">
                    {job.company} — {job.title}
                  </option>
                ))}
              </select>
            </div>

            <Link to={`/student/match-results?job=${selectedJobId}`} className="shrink-0">
              <Button variant="secondary" size="sm">
                View Full Match Report
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Overview Diagnostic Card - Midnight Navy Branding */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] shadow-xl space-y-6 relative overflow-hidden">
        
        {/* Subtle Ambient Glows */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#FBB72E]/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-[#072658]/35 rounded-full blur-3xl pointer-events-none" />

        {/* Top Benchmark Header Row */}
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#0f2d5c]">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FBB72E] flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-[#FBB72E]" /> Target Role Benchmark
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">{selectedJob.title}</h2>
            <p className="text-xs text-slate-300">
              {selectedJob.company} • Benchmark Score:{" "}
              <span className="text-[#FBB72E] font-bold">{selectedJob.matchScore || 94}% Compatibility</span>
              <span className="text-slate-500 mx-2">•</span>
              <span>Min CGPA: {selectedJob.minCgpa || 7.5}</span>
            </p>
          </div>

          {/* Diagnostic Metric Summary Cards in a Row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0 self-start sm:self-auto">
            <div className="px-4 py-2.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
              <span className="text-[11px] text-slate-300 block font-medium">Core Match</span>
              <span className="text-lg font-bold text-[#FBB72E]">
                {mockSkillGap.overallMatchScore || 88}%
              </span>
            </div>

            <div className="px-4 py-2.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
              <span className="text-[11px] text-slate-300 block font-medium">Critical Gaps</span>
              <span className="text-lg font-bold text-amber-400">
                {highPriorityCount} Skills
              </span>
            </div>

            <div className="col-span-2 sm:col-span-1 px-4 py-2.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
              <span className="text-[11px] text-slate-300 block font-medium">Projected Lift</span>
              <span className="text-lg font-bold text-emerald-400">+18% Match</span>
            </div>
          </div>
        </div>

        {/* Narrative Synthesis & Recommended Strategy */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="md:col-span-2 p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] space-y-1.5">
            <span className="text-xs font-bold text-[#FBB72E] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FBB72E]" /> Diagnostic Summary
            </span>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {mockSkillGap.summary}
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] space-y-1.5 flex flex-col justify-between">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-emerald-400" /> Actionable Strategy
            </span>
            <p className="text-xs text-slate-300 leading-relaxed">
              {mockSkillGap.recommendedAction}
            </p>
          </div>
        </div>

      </div>

      {/* Dual Columns: Identified Skill Gaps vs Verified Strong Competencies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
        
        {/* LEFT COLUMN: Identified Gaps (Actionable) */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-[#E2E8F0]">
            <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#FBB72E]" />
              <span>Identified Skill Gaps ({mockSkillGap.gapSkills.length})</span>
            </h3>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1 bg-white border border-[#E2E8F0] p-1 rounded-xl text-xs">
              {["All", "High", "Medium"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPriorityFilter(tab)}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-colors cursor-pointer ${
                    priorityFilter === tab
                      ? "bg-[#011940] text-white"
                      : "text-[#64748B] hover:text-[#011940]"
                  }`}
                >
                  {tab === "All" ? `All (${mockSkillGap.gapSkills.length})` : `${tab} Priority`}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            {filteredGaps.map((gap, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs hover:border-[#CBD5E1] transition-all space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#181818]">{gap.name}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          gap.priority === "High"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {gap.priority} Priority
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FBB72E]/15 text-[#181818] border border-[#FBB72E]/40 font-bold">
                        {gap.impact}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSkillToRoadmap(gap.name)}
                    disabled={addedSkills[gap.name]}
                    className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
                      addedSkills[gap.name]
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                        : "bg-[#FBB72E] hover:bg-[#e5a525] text-[#181818] shadow-xs hover:shadow-sm"
                    }`}
                  >
                    {addedSkills[gap.name] ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Added to Roadmap</span>
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Add to Roadmap</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Progress Indicators */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-[11px] text-[#64748B]">
                    <span>Your Estimated Level: <strong className="text-[#011940]">{gap.current}%</strong></span>
                    <span>Target Requirement: <strong className="text-[#011940]">{gap.required}%</strong></span>
                  </div>
                  <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-[#FBB72E] h-2.5 rounded-full transition-all duration-500"
                      style={{ width: `${gap.current}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Verified Strong Competencies */}
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-1 border-b border-[#E2E8F0]">
            <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Verified Competencies ({mockSkillGap.strongSkills.length})</span>
            </h3>
            <span className="text-xs text-[#64748B] flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Confirmed by resume
            </span>
          </div>

          <div className="space-y-3">
            {mockSkillGap.strongSkills.map((item, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-xs space-y-3 hover:border-[#CBD5E1] transition-all"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#181818]">{item.name}</h4>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                    {item.status} ({item.proficiency}%)
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#64748B]">
                    <span>Proficiency Score</span>
                    <span className="font-semibold text-emerald-700">{item.proficiency}%</span>
                  </div>
                  <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2.5 rounded-full transition-all duration-500"
                      style={{ width: `${item.proficiency}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Actionable Learning Roadmap Accelerator Card */}
          <div className="p-6 rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] shadow-lg space-y-4 text-center">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-[#FBB72E] flex items-center justify-center gap-1.5">
                <TrendingUp className="w-3.5 h-3.5 text-[#FBB72E]" /> Personalized Roadmap
              </span>
              <h4 className="text-base font-bold text-white">
                Ready to turn these diagnostics into an active study schedule?
              </h4>
              <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
                Follow personalized weekly milestones to close Docker, Kubernetes, and Redis gaps before recruitment deadlines.
              </p>
            </div>

            <Link to="/student/roadmap" className="inline-block">
              <Button variant="primary" size="md" icon={ArrowRight} iconPosition="right">
                Open Adaptive Learning Roadmap
              </Button>
            </Link>
          </div>
        </div>

      </div>

    </div>
  );
}

export default SkillGapAnalysis;
