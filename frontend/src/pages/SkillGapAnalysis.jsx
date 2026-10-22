import { useState, useMemo, useEffect } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Briefcase,
  PlusCircle,
  Check,
  ChevronRight,
  TrendingUp,
  Target,
} from "lucide-react";
import Button from "../components/Button";
import { mockSkillGap, mockJobs } from "../data/mockData";
import { api, isPlacementRole } from "../services/api";

export function SkillGapAnalysis() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedJobId = searchParams.get("job") || "job_01";
  const [addedSkills, setAddedSkills] = useState({});
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [skillGapData, setSkillGapData] = useState(mockSkillGap);

  useEffect(() => {
    let isMounted = true;
    async function fetchSkillGap() {
      try {
        const live = await api.students.getSkillGap(selectedJobId);
        if (isMounted && live) {
          setSkillGapData(live);
        }
      } catch (err) {
        console.warn("Using fallback skill gap data:", err);
      }
    }
    fetchSkillGap();
    return () => {
      isMounted = false;
    };
  }, [selectedJobId]);

  const activeSkillGap = useMemo(() => {
    const rawGaps = skillGapData.gapSkills || skillGapData.gap_skills || mockSkillGap.gapSkills;
    return {
      targetRole: skillGapData.targetRole || skillGapData.target_role || mockSkillGap.targetRole,
      overallMatchScore: skillGapData.overallMatchScore ?? skillGapData.match_percentage ?? mockSkillGap.overallMatchScore,
      summary: skillGapData.summary || mockSkillGap.summary,
      strongSkills: skillGapData.strongSkills || mockSkillGap.strongSkills,
      gapSkills: rawGaps.map((g, idx) => ({
        ...g,
        current: g.current ?? (idx === 0 ? 40 : 35),
        required: g.required ?? 85,
      })),
      recommendedAction: skillGapData.recommendedAction || mockSkillGap.recommendedAction,
    };
  }, [skillGapData]);

  const handleJobChange = (newJobId) => {
    setSearchParams({ job: newJobId });
  };

  const selectedJob = mockJobs.find((j) => j.id === selectedJobId) || mockJobs[0];
  const currentRole = api.auth.getRole() || "student";

  const handleAddSkillToRoadmap = (skillName) => {
    setAddedSkills((prev) => ({ ...prev, [skillName]: true }));
  };

  // Filtered gap skills by priority
  const filteredGaps = useMemo(() => {
    if (priorityFilter === "All") return activeSkillGap.gapSkills;
    return activeSkillGap.gapSkills.filter(
      (gap) => gap.priority.toLowerCase() === priorityFilter.toLowerCase()
    );
  }, [activeSkillGap, priorityFilter]);

  const highPriorityCount = activeSkillGap.gapSkills.filter(
    (g) => g.priority === "High"
  ).length;


  return (
    <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
      
      {/* Page Header Area */}
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#011940] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            to={isPlacementRole(currentRole) ? "/placement/dashboard" : "/student/dashboard"}
            className="hover:text-[#011940] transition-colors"
          >
            {isPlacementRole(currentRole) ? "Placement Portal" : "Student Dashboard"}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-[#011940]">Skill Gap Analysis</span>
        </nav>

        {/* Page Header & Benchmark Selector Bar */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#011940] tracking-tight">
              Skill Gap Analysis
            </h1>
            <p className="text-sm text-[#64748B] mt-1">
              Compare your verified profile competencies against recruitment benchmarks for campus placement drives.
            </p>
          </div>

          {/* Target Role Selector and Match Report Link */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <div className="relative flex items-center bg-white border border-[#CBD5E1] rounded-lg px-3 py-2 shadow-2xs">
              <Briefcase className="w-4 h-4 text-[#64748B] mr-2 shrink-0" />
              <label htmlFor="target-job-select" className="sr-only">
                Target Role Benchmark
              </label>
              <select
                id="target-job-select"
                aria-label="Select Target Role Benchmark"
                value={selectedJobId}
                onChange={(e) => handleJobChange(e.target.value)}
                className="bg-transparent text-sm font-semibold text-[#181818] outline-none cursor-pointer pr-2"
              >
                {mockJobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.company} — {job.title}
                  </option>
                ))}
              </select>
            </div>

            <Link to={`/student/match-results?job=${selectedJobId}`} className="shrink-0">
              <Button variant="outline" size="sm">
                View Match Report
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Target Benchmark Overview Card */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-xs overflow-hidden">
        {/* Top Header & Core Metrics */}
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] bg-slate-50/60">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-[#011940]" /> Target Role Benchmark
              </span>
              <h2 className="text-xl font-bold text-[#011940] tracking-tight">
                {selectedJob.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#64748B]">
                <span className="font-semibold text-[#181818]">{selectedJob.company}</span>
                <span className="text-slate-300">•</span>
                <span>Role Benchmark: <strong className="text-[#011940]">{selectedJob.matchScore || 94}% Compatibility</strong></span>
                <span className="text-slate-300">•</span>
                <span>Min CGPA: <strong className="text-[#011940]">{selectedJob.minCgpa || 7.5}</strong></span>
              </div>
            </div>

            {/* Practical Metric Tiles */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full sm:w-auto shrink-0">
              <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 text-center shadow-2xs">
                <span className="text-xs text-[#64748B] block font-medium">Your Match</span>
                <span className="text-xl font-bold text-[#011940]">
                  {activeSkillGap.overallMatchScore || 88}%
                </span>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 text-center shadow-2xs">
                <span className="text-xs text-[#64748B] block font-medium">Critical Gaps</span>
                <span className="text-xl font-bold text-amber-600">
                  {highPriorityCount} Skills
                </span>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 text-center shadow-2xs">
                <span className="text-xs text-[#64748B] block font-medium">Potential Fit</span>
                <span className="text-xl font-bold text-emerald-600">
                  +18% Lift
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Narrative Diagnostics & Next Recommended Action */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#011940] uppercase tracking-wider">
              <AlertCircle className="w-4 h-4 text-[#011940]" />
              <span>Diagnostic Evaluation</span>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed pt-1">
              {activeSkillGap.summary}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#011940] uppercase tracking-wider">
              <TrendingUp className="w-4 h-4 text-emerald-600" />
              <span>Recommended Strategy</span>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed pt-1">
              {activeSkillGap.recommendedAction}
            </p>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Identified Skill Gaps vs Verified Competencies */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        
        {/* LEFT COLUMN: Identified Skill Gaps */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-xs overflow-hidden">
          {/* Header with Segmented Filter Control */}
          <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
            <div>
              <h3 className="text-base font-bold text-[#011940]">
                Identified Skill Gaps ({activeSkillGap.gapSkills.length})
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Priority topics required to meet role benchmark
              </p>
            </div>

            {/* Segmented Filter Control */}
            <div className="inline-flex bg-[#F1F5F9] p-0.5 rounded-lg border border-[#E2E8F0] text-xs self-start sm:self-auto">
              {["All", "High", "Medium"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPriorityFilter(tab)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                    priorityFilter === tab
                      ? "bg-white text-[#011940] font-semibold shadow-2xs"
                      : "text-[#64748B] hover:text-[#011940]"
                  }`}
                >
                  {tab === "All" ? `All (${activeSkillGap.gapSkills.length})` : `${tab} Priority`}
                </button>
              ))}
            </div>
          </div>

          {/* Gaps List with Dividers */}
          <div className="divide-y divide-[#E2E8F0]">
            {filteredGaps.map((gap, index) => (
              <div key={index} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#181818]">{gap.name}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded font-medium border ${
                          gap.priority === "High"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {gap.priority} Priority
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded font-medium bg-slate-100 text-slate-700 border border-slate-200">
                        {gap.impact}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleAddSkillToRoadmap(gap.name)}
                    disabled={addedSkills[gap.name]}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer shrink-0 ${
                      addedSkills[gap.name]
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                        : "bg-[#FBB72E] hover:bg-[#e5a525] text-[#181818] shadow-2xs"
                    }`}
                  >
                    {addedSkills[gap.name] ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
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
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#64748B]">
                    <span>Current Level: <strong className="text-[#181818] font-medium">{gap.current}%</strong></span>
                    <span>Target Level: <strong className="text-[#181818] font-medium">{gap.required}%</strong></span>
                  </div>
                  <div className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-[#FBB72E] h-2 rounded-full transition-all duration-300"
                      style={{ width: `${gap.current}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN: Verified Competencies */}
        <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-xs overflow-hidden">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex items-center justify-between bg-slate-50/60">
            <div>
              <h3 className="text-base font-bold text-[#011940]">
                Verified Competencies ({activeSkillGap.strongSkills.length})
              </h3>
              <p className="text-xs text-[#64748B] mt-0.5">
                Confirmed via resume and coursework
              </p>
            </div>
            <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Confirmed
            </span>
          </div>

          {/* Verified Skills List with Dividers */}
          <div className="divide-y divide-[#E2E8F0]">
            {activeSkillGap.strongSkills.map((item, index) => (
              <div key={index} className="p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#181818]">{item.name}</h4>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {item.status} ({item.proficiency}%)
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-[#64748B]">
                    <span>Proficiency Score</span>
                    <span className="font-semibold text-emerald-700">{item.proficiency}%</span>
                  </div>
                  <div className="w-full bg-[#F1F5F9] border border-[#E2E8F0] rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-emerald-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${item.proficiency}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Learning Roadmap CTA Banner */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#011940]">
            Ready to turn these diagnostics into an active study schedule?
          </h3>
          <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
            Follow structured weekly milestones to close Docker, Vector Databases, and System Design gaps before campus recruitment deadlines.
          </p>
        </div>

        <Link to="/student/roadmap" className="shrink-0">
          <Button variant="primary" size="md" icon={ArrowRight} iconPosition="right">
            Open Adaptive Learning Roadmap
          </Button>
        </Link>
      </div>

    </div>
  );
}

export default SkillGapAnalysis;
