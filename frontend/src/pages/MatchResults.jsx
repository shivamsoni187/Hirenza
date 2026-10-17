import { useSearchParams, Link } from 'react-router-dom';
import {
  Target,
  Sparkles,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import Button from '../components/Button';
import { mockMatchReport, mockJobs } from '../data/mockData';

export function MatchResults() {
  const [searchParams] = useSearchParams();
  const jobId = searchParams.get('job') || 'job_01';
  const job = mockJobs.find((j) => j.id === jobId) || mockJobs[0];
  const report = mockMatchReport;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-2">
            <Target className="w-3.5 h-3.5" />
            <span>AI Semantic Fit Report</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Job Match & Compatibility Report
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Deep vector comparison between candidate profile and target job specifications.
          </p>
        </div>

        <Link to="/placement/jobs">
          <Button variant="secondary" size="sm">
            View All Job Openings
          </Button>
        </Link>
      </div>

      {/* Main Score Showcase Card */}
      <div className="rounded-3xl bg-gradient-to-r from-indigo-950/40 via-slate-900 to-purple-950/40 border border-indigo-500/30 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-4">
            <img
              src={job.logo}
              alt={job.company}
              className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-500/30"
            />
            <div>
              <span className="text-xs font-semibold text-indigo-400">{job.company}</span>
              <h2 className="text-xl font-bold text-white">{job.title}</h2>
              <p className="text-xs text-slate-400 mt-0.5">Candidate: {report.candidateName} • CGPA 8.92</p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-slate-950/80 p-4 rounded-2xl border border-slate-800">
            <div className="text-center">
              <span className="text-xs text-slate-400 font-semibold block">Overall Match</span>
              <span className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                {report.matchScore}%
              </span>
            </div>
            <div className="h-8 w-px bg-slate-800" />
            <div className="text-left text-xs">
              <span className="text-emerald-400 font-bold block flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Highly Recommended
              </span>
              <span className="text-slate-400">Exceeds 90% benchmark</span>
            </div>
          </div>
        </div>

        {/* 4 Dimension Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
            <span className="text-[11px] text-slate-400 block font-medium">Core Skills Match</span>
            <span className="text-lg font-bold text-white mt-1 block">{report.breakdown.skillsMatch}%</span>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-emerald-400 h-1.5 rounded-full" style={{ width: `${report.breakdown.skillsMatch}%` }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
            <span className="text-[11px] text-slate-400 block font-medium">Experience & Projects</span>
            <span className="text-lg font-bold text-white mt-1 block">{report.breakdown.experienceFit}%</span>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-indigo-400 h-1.5 rounded-full" style={{ width: `${report.breakdown.experienceFit}%` }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
            <span className="text-[11px] text-slate-400 block font-medium">Academic Eligibility</span>
            <span className="text-lg font-bold text-white mt-1 block">{report.breakdown.educationCgpa}%</span>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-purple-400 h-1.5 rounded-full" style={{ width: `${report.breakdown.educationCgpa}%` }} />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 text-center">
            <span className="text-[11px] text-slate-400 block font-medium">Culture & Readiness</span>
            <span className="text-lg font-bold text-white mt-1 block">{report.breakdown.cultureAlignment}%</span>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div className="bg-cyan-400 h-1.5 rounded-full" style={{ width: `${report.breakdown.cultureAlignment}%` }} />
            </div>
          </div>
        </div>

        {/* AI Narrative Analysis */}
        <div className="p-5 rounded-2xl bg-slate-950/90 border border-slate-800 space-y-2">
          <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" /> AI Recruiter Summary
          </span>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {report.aiAnalysis}
          </p>
        </div>
      </div>

      {/* Keywords Comparison Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Matched Keywords */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Matched Skills & Keywords ({report.matchingKeywords.length})
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              Validated
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {report.matchingKeywords.map((kw, i) => (
              <span
                key={i}
                className="text-xs px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 font-medium flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> {kw}
              </span>
            ))}
          </div>
        </div>

        {/* Missing Keywords */}
        <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" /> Missing / Bonus Competencies ({report.missingKeywords.length})
            </h3>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
              Low Risk
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {report.missingKeywords.map((kw, i) => (
              <span
                key={i}
                className="text-xs px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 font-medium flex items-center gap-1.5"
              >
                <XCircle className="w-3.5 h-3.5 text-rose-400" /> {kw}
              </span>
            ))}
          </div>

          <p className="text-[11px] text-slate-400 leading-normal pt-2">
            Tip: These skills are listed as bonus qualifications. Addressing them on your roadmap can push your match score to 98%.
          </p>
        </div>
      </div>
    </div>
  );
}

export default MatchResults;
