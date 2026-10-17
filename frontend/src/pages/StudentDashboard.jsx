import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import { mockCurrentUser, mockJobs, mockSkillGap } from '../data/mockData';
import Button from '../components/Button';

export function StudentDashboard() {
  const student = mockCurrentUser;
  const recommendedJobs = mockJobs.slice(0, 3);

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Welcome Banner */}
      <div className="relative rounded-3xl bg-gradient-to-r from-indigo-900/40 via-purple-900/30 to-slate-900 border border-indigo-500/20 p-6 sm:p-8 overflow-hidden backdrop-blur-xl">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Campus Placement Season 2026</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              Welcome back, {student.name}
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Targeting: <span className="text-indigo-300 font-semibold">{student.targetRole}</span> • {student.department}
            </p>
          </div>

          <div className="flex items-center gap-4 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl shadow-lg">
            <div className="relative flex items-center justify-center">
              <div className="w-16 h-16 rounded-full border-4 border-slate-800 flex items-center justify-center">
                <div className="text-center">
                  <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
                    {student.readinessScore}%
                  </span>
                </div>
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Tier-1 Placement Ready</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">Top 5% in your branch</p>
              <Link to="/student/skill-gap" className="text-xs text-indigo-400 hover:underline font-medium inline-block mt-1">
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
          className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-indigo-500/50 hover:bg-slate-900 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <FileText className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
            Resume Intelligence
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Last parsed: {student.resumeFileName} (ATS Score 92/100)
          </p>
        </Link>

        <Link
          to="/student/skill-gap"
          className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-purple-500/50 hover:bg-slate-900 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 text-purple-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Compass className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors">
            Skill Gap Matrix
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            2 critical competencies to bridge for +8% higher match
          </p>
        </Link>

        <Link
          to="/student/roadmap"
          className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/50 hover:bg-slate-900 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <MapPin className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
            Learning Roadmap
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Phase 1 in progress: Docker & Microservices (65%)
          </p>
        </Link>

        <Link
          to="/student/interview-prep"
          className="p-5 rounded-2xl bg-slate-900/70 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-900 transition-all group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
            <Bot className="w-5 h-5" />
          </div>
          <h3 className="text-sm font-bold text-white group-hover:text-amber-300 transition-colors">
            Mock Interview AI
          </h3>
          <p className="text-xs text-slate-400 mt-1">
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
              <Briefcase className="w-5 h-5 text-indigo-400" />
              <h2 className="text-lg font-bold text-white">Top Recommended Campus Drives</h2>
            </div>
            <Link to="/placement/jobs" className="text-xs text-indigo-400 hover:underline font-semibold flex items-center gap-1">
              Browse all 24 drives <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {recommendedJobs.map((job) => (
              <div
                key={job.id}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="flex items-start gap-4">
                  <img
                    src={job.logo}
                    alt={job.company}
                    className="w-12 h-12 rounded-xl object-cover ring-1 ring-slate-800"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white">{job.title}</h4>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold">
                        {job.matchScore}% Match
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {job.company} • {job.location} • <span className="text-indigo-400 font-semibold">{job.salary}</span>
                    </p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {job.skillsRequired.slice(0, 4).map((skill, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                  <Link to={`/student/match-results?job=${job.id}`} className="w-full sm:w-auto">
                    <Button variant="outline" size="sm" fullWidth icon={Target}>
                      Match Report
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Skill Gap Diagnostics Snapshot */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Compass className="w-5 h-5 text-purple-400" />
              Skill Diagnostic
            </h2>
            <Link to="/student/skill-gap" className="text-xs text-purple-400 hover:underline font-semibold">
              Full Matrix
            </Link>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-5">
            <div>
              <p className="text-xs font-semibold text-slate-400">Target Role Benchmark</p>
              <p className="text-sm font-bold text-white mt-0.5">{mockSkillGap.targetRole}</p>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-300 uppercase tracking-wider text-[10px]">
                High Priority Bridge Skills
              </p>
              {mockSkillGap.gapSkills.slice(0, 3).map((gap, idx) => (
                <div key={idx} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300 font-medium">{gap.name}</span>
                    <span className="text-amber-400 font-semibold">{gap.impact}</span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-amber-500 h-1.5 rounded-full"
                      style={{ width: `${gap.current}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-800">
              <Link to="/student/roadmap">
                <Button variant="secondary" size="sm" fullWidth icon={MapPin}>
                  Jump to Learning Roadmap
                </Button>
              </Link>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

export default StudentDashboard;
