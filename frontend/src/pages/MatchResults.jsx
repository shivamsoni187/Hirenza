import { useSearchParams, Link } from "react-router-dom";
import {
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import Button from "../components/Button";
import { mockMatchReport, mockJobs } from "../data/mockData";

export function MatchResults() {
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get("job") || "job_01";
  const job = mockJobs.find((j) => j.id === jobId) || mockJobs[0];
  const report = mockMatchReport;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Target className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>AI Semantic Fit Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Job Match & Compatibility Report
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Deep vector comparison between candidate profile and target job specifications.
          </p>
        </div>

        <Link to="/placement/jobs">
          <Button variant="secondary" size="sm">
            View All Job Openings
          </Button>
        </Link>
      </div>

      {/* Main Score Showcase Card - Midnight Navy Brand Header */}
      <div className="rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] p-6 sm:p-8 space-y-6 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#0f2d5c]">
          <div className="flex items-center gap-4">
            <img
              src={job.logo}
              alt={job.company}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-[#0f2d5c]"
            />
            <div>
              <span className="text-xs font-bold text-[#FBB72E]">{job.company}</span>
              <h2 className="text-xl font-bold text-white">{job.title}</h2>
              <p className="text-xs text-slate-300 mt-0.5">Candidate: {report.candidateName} • CGPA 8.92</p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-[#00102b] p-4 rounded-2xl border border-[#0f2d5c]">
            <div className="text-center">
              <span className="text-xs text-slate-400 font-semibold block">Overall Match</span>
              <span className="text-2xl font-black text-[#FBB72E]">
                {report.matchScore}%
              </span>
            </div>
            <div className="h-8 w-px bg-[#0f2d5c]" />
            <div className="text-left text-xs">
              <span className="text-[#FBB72E] font-bold block flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#FBB72E]" /> Highly Recommended
              </span>
              <span className="text-slate-300">Exceeds 90% benchmark</span>
            </div>
          </div>
        </div>

        {/* 4 Dimension Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
            <span className="text-[11px] text-slate-300 block font-medium">Core Skills Match</span>
            <span className="text-lg font-bold text-[#FBB72E] mt-1 block">{report.breakdown.skillsMatch}%</span>
            <div className="w-full bg-[#011940] h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#FBB72E] h-1.5 rounded-full" style={{ width: `${report.breakdown.skillsMatch}%` }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
            <span className="text-[11px] text-slate-300 block font-medium">Experience & Projects</span>
            <span className="text-lg font-bold text-[#FBB72E] mt-1 block">{report.breakdown.experienceFit}%</span>
            <div className="w-full bg-[#011940] h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#FBB72E] h-1.5 rounded-full" style={{ width: `${report.breakdown.experienceFit}%` }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
            <span className="text-[11px] text-slate-300 block font-medium">Academic Eligibility</span>
            <span className="text-lg font-bold text-[#FBB72E] mt-1 block">{report.breakdown.educationCgpa}%</span>
            <div className="w-full bg-[#011940] h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#FBB72E] h-1.5 rounded-full" style={{ width: `${report.breakdown.educationCgpa}%` }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
            <span className="text-[11px] text-slate-300 block font-medium">Culture & Readiness</span>
            <span className="text-lg font-bold text-[#FBB72E] mt-1 block">{report.breakdown.cultureAlignment}%</span>
            <div className="w-full bg-[#011940] h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-[#FBB72E] h-1.5 rounded-full" style={{ width: `${report.breakdown.cultureAlignment}%` }} />
            </div>
          </div>
        </div>

        {/* AI Narrative Analysis */}
        <div className="p-5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] space-y-2">
          <span className="text-xs font-bold text-[#FBB72E] uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#FBB72E]" /> AI Recruiter Summary
          </span>
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            {report.aiAnalysis}
          </p>
        </div>
      </div>

      {/* Keywords Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Matched Keywords */}
        <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#011940] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Matched Skills & Keywords ({report.matchingKeywords.length})
            </h3>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
              Validated
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {report.matchingKeywords.map((kw, i) => (
              <span
                key={i}
                className="text-xs px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold flex items-center gap-1.5 shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> {kw}
              </span>
            ))}
          </div>
        </div>

        {/* Missing Keywords */}
        <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#011940] flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-500" /> Missing / Bonus Competencies ({report.missingKeywords.length})
            </h3>
            <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 font-semibold">
              Low Risk
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {report.missingKeywords.map((kw, i) => (
              <span
                key={i}
                className="text-xs px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium flex items-center gap-1.5 shadow-xs"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-500" /> {kw}
              </span>
            ))}
          </div>

          <p className="text-[11px] text-[#64748B] leading-normal pt-2">
            Tip: These skills are listed as bonus qualifications. Addressing them on your roadmap can push your match score to 98%.
          </p>
        </div>
      </div>
    </div>
  );
}

export default MatchResults;
