import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  FileText,
  Compass,
  MapPin,
  Bot,
  Briefcase,
  ArrowRight,
  CheckCircle2,
  Target,
  Send,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { api } from "../services/api";
import Button from "../components/Button";

export function StudentDashboard() {
  const cachedUser = api.auth.getCurrentUser() || {};
  const [profile, setProfile] = useState(cachedUser);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [skillGap, setSkillGap] = useState(null);
  const [skillGapLoading, setSkillGapLoading] = useState(true);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [applyingJobId, setApplyingJobId] = useState(null);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setJobsLoading(true);
      setSkillGapLoading(true);
      try {
        const [liveJobs, myApps, liveProfile, liveSkillGap] = await Promise.all([
          api.jobs.getAll().catch(() => []),
          api.applications.getMyApplications().catch(() => []),
          api.students.getProfile().catch(() => null),
          api.students.getSkillGap().catch(() => null),
        ]);
        if (isMounted) {
          if (Array.isArray(liveJobs)) {
            setJobs(liveJobs.slice(0, 4));
          }
          if (Array.isArray(myApps)) {
            setAppliedJobIds(new Set(myApps.map((a) => a.job_id)));
          }
          if (liveProfile) {
            setProfile((prev) => ({
              ...prev,
              ...liveProfile,
              name: liveProfile.name || prev.name,
              targetRole: liveProfile.targetRole || prev.targetRole,
              readinessScore: liveProfile.readinessScore ?? prev.readinessScore,
              department: liveProfile.department || prev.department,
            }));
          }
          if (liveSkillGap) {
            setSkillGap(liveSkillGap);
          }
        }
      } catch (err) {
        console.warn("Could not load live student dashboard data:", err);
      } finally {
        if (isMounted) {
          setJobsLoading(false);
          setSkillGapLoading(false);
        }
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleApply = async (job) => {
    setFeedback(null);
    setApplyingJobId(job.id);
    try {
      await api.applications.apply(job.id);
      setAppliedJobIds((prev) => new Set([...prev, job.id]));
      setFeedback({
        type: "success",
        message: `Application submitted successfully for ${job.title} at ${job.company}!`,
      });
      setTimeout(() => setFeedback(null), 5000);
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Failed to submit application.",
      });
      setTimeout(() => setFeedback(null), 6000);
    } finally {
      setApplyingJobId(null);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Welcome Banner - Midnight Navy Feature Header */}
      <div className="relative rounded-3xl bg-[#011940] border border-[#0f2d5c] p-6 sm:p-8 overflow-hidden shadow-lg text-white">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FBB72E]/15 border border-[#FBB72E]/30 text-[#FBB72E] text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Campus Placement Season 2026</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Welcome back, {profile.name || "Student"}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Targeting: <span className="text-[#FBB72E] font-semibold">{profile.targetRole || "Engineering"}</span> • {profile.department || "Computer Science"}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-[#00102b] border border-[#0f2d5c] p-4 rounded-2xl shadow-md">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-[#FBB72E] flex items-center justify-center bg-[#011940]">
                <div className="text-center">
                  <span className="text-lg font-black text-[#FBB72E]">
                    {profile.readinessScore ?? 88}%
                  </span>
                </div>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FBB72E]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tier-1 Placement Ready</span>
              </div>
              <p className="text-[11px] text-slate-300 mt-0.5">Top 5% in your branch</p>
              <Link to="/student/skill-gap" className="text-xs text-[#FBB72E] hover:underline font-semibold inline-block mt-1">
                View Readiness Breakdown →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Access Action Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/student/resume-upload"
          className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:shadow-md hover:border-[#CBD5E1] transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#011940] text-[#FBB72E] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#011940] group-hover:text-[#FBB72E] transition-colors">
            Resume Intelligence
          </h3>
          <p className="text-xs text-[#64748B] mt-1">
            Last parsed: {profile.resumeFileName || "Active Profile Resume"} (ATS Score 92/100)
          </p>
        </Link>

        <Link
          to="/student/skill-gap"
          className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:shadow-md hover:border-[#CBD5E1] transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#011940] text-[#FBB72E] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
            <Compass className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#011940] group-hover:text-[#FBB72E] transition-colors">
            Skill Gap Matrix
          </h3>
          <p className="text-xs text-[#64748B] mt-1">
            2 critical competencies to bridge for +8% higher match
          </p>
        </Link>

        <Link
          to="/student/roadmap"
          className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:shadow-md hover:border-[#CBD5E1] transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#011940] text-[#FBB72E] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#011940] group-hover:text-[#FBB72E] transition-colors">
            Learning Roadmap
          </h3>
          <p className="text-xs text-[#64748B] mt-1">
            Phase 1 in progress: Docker & Microservices (65%)
          </p>
        </Link>

        <Link
          to="/student/interview-prep"
          className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:shadow-md hover:border-[#CBD5E1] transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-[#011940] text-[#FBB72E] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform shadow-sm">
            <Bot className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-[#011940] group-hover:text-[#FBB72E] transition-colors">
            Mock Interview AI
          </h3>
          <p className="text-xs text-[#64748B] mt-1">
            Practice live questions with real-time feedback
          </p>
        </Link>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Cols: Matched Campus Drives */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#011940]" />
              <h2 className="text-lg font-bold text-[#011940]">Top Recommended Campus Drives</h2>
            </div>
            <Link to="/student/match-results" className="text-xs text-[#011940] hover:text-[#072658] font-bold flex items-center gap-1">
              Browse all {jobs.length} drives <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Application Notification Banner */}
          {feedback && (
            <div
              className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-center justify-between shadow-sm animate-in fade-in duration-300 ${
                feedback.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              <div className="flex items-center gap-2">
                {feedback.type === "success" ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                )}
                <span className="font-semibold">{feedback.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="font-bold text-xs p-1"
              >
                ✕
              </button>
            </div>
          )}

          <div className="space-y-3">
            {jobsLoading ? (
              <div className="p-8 rounded-2xl bg-white border border-[#E2E8F0] text-center space-y-2">
                <RefreshCw className="w-6 h-6 text-[#011940] animate-spin mx-auto" />
                <p className="text-xs text-[#64748B]">Loading campus placement drives...</p>
              </div>
            ) : jobs.length === 0 ? (
              <div className="p-8 rounded-2xl bg-white border border-[#E2E8F0] text-center space-y-2">
                <Briefcase className="w-8 h-8 text-[#64748B] mx-auto opacity-70" />
                <p className="text-sm font-semibold text-[#181818]">No campus placement drives posted yet.</p>
                <p className="text-xs text-[#64748B]">Eligible recruitment drives posted by the placement cell will appear here.</p>
              </div>
            ) : (
              jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:border-[#CBD5E1] transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-4">
                    {job.logo ? (
                      <img
                        src={job.logo}
                        alt={job.company}
                        className="w-12 h-12 rounded-xl object-cover ring-1 ring-[#E2E8F0]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] flex items-center justify-center font-bold text-[#011940] text-base shrink-0">
                        {job.company ? job.company.charAt(0).toUpperCase() : "C"}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-[#181818]">{job.title}</h4>
                        {job.matchScore ? (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40 font-bold">
                            {job.matchScore}% Match
                          </span>
                        ) : null}
                      </div>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {job.company} • {job.location} • <span className="text-[#011940] font-bold">{job.salary}</span>
                      </p>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {(job.skillsRequired || []).slice(0, 4).map((skill, i) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-[#F5F7FB] border border-[#E2E8F0] text-[#181818] font-medium">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0 justify-end">
                    {appliedJobIds.has(job.id) ? (
                      <div className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Applied
                      </div>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        icon={applyingJobId === job.id ? RefreshCw : Send}
                        disabled={applyingJobId === job.id}
                        onClick={() => handleApply(job)}
                        className={applyingJobId === job.id ? "opacity-75" : ""}
                      >
                        {applyingJobId === job.id ? "Submitting..." : "Apply"}
                      </Button>
                    )}
                    <Link to={`/student/match-results?job=${job.id}`}>
                      <Button variant="primary" size="sm" icon={Target}>
                        Match Report
                      </Button>
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right 1 Col: Skill Gap Diagnostics Snapshot */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#011940]" />
              Skill Diagnostic
            </h2>
            <Link to="/student/skill-gap" className="text-xs text-[#011940] hover:underline font-bold">
              Full Matrix
            </Link>
          </div>

          {skillGapLoading ? (
            <div className="p-6 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm text-center space-y-2">
              <RefreshCw className="w-5 h-5 text-[#011940] animate-spin mx-auto" />
              <p className="text-xs text-[#64748B]">Calculating skill diagnostics...</p>
            </div>
          ) : skillGap && (skillGap.gap_skills?.length > 0 || skillGap.gapSkills?.length > 0) ? (
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-5">
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Target Role Benchmark</p>
                <p className="text-sm font-bold text-[#181818] mt-0.5">{skillGap.target_role || skillGap.targetRole || profile.targetRole || "Campus Benchmark"}</p>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-bold text-[#011940] uppercase tracking-wider text-[10px]">
                  High Priority Bridge Skills
                </p>
                {(skillGap.gap_skills || skillGap.gapSkills || []).slice(0, 3).map((gap, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#181818] font-semibold">{gap.name}</span>
                      <span className="text-[#011940] font-bold">{gap.impact}</span>
                    </div>
                    <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden">
                      <div
                        className="bg-[#FBB72E] h-2 rounded-full"
                        style={{ width: `${gap.current || 40}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-[#E2E8F0]">
                <Link to="/student/roadmap">
                  <Button variant="secondary" size="sm" fullWidth icon={MapPin}>
                    Jump to Learning Roadmap
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-4 text-center">
              <Compass className="w-8 h-8 text-[#011940] mx-auto opacity-70" />
              <div>
                <p className="text-xs font-semibold text-[#64748B]">Skill Gap Diagnostics</p>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">
                  Upload an active resume to view real-time skill gaps and benchmark against recruitment drives.
                </p>
              </div>
              <div className="pt-2">
                <Link to="/student/resume-upload" className="block">
                  <Button variant="secondary" size="sm" fullWidth icon={FileText}>
                    Upload Resume
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default StudentDashboard;
