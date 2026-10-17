import { Link } from 'react-router-dom';
import {
  Briefcase,
  Users,
  PlusCircle,
  ArrowRight,
  Sparkles,
  BarChart3,
} from 'lucide-react';
import Button from '../components/Button';
import { mockPlacementStats, mockJobs, mockCandidates } from '../data/mockData';

export function PlacementDashboard() {
  const stats = mockPlacementStats;
  const activeJobs = mockJobs;
  const topCandidates = mockCandidates.slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Placement & Corporate Relations Cell</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Campus Placement Command Hub
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Real-time analytics, recruitment drives, automated AI candidate ranking, and department CTC statistics.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/placement/jobs">
            <Button variant="primary" icon={PlusCircle}>
              Manage Drives
            </Button>
          </Link>
          <Link to="/placement/rankings">
            <Button variant="secondary" icon={Users}>
              Rank Candidates
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Stats Ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Placement Rate</span>
          <p className="text-3xl font-extrabold text-white">{stats.placementRate}%</p>
          <p className="text-xs text-emerald-400 font-medium">{stats.placedStudents} / {stats.registeredStudents} Placed</p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Average Package</span>
          <p className="text-3xl font-extrabold text-indigo-400">{stats.averagePackage}</p>
          <p className="text-xs text-slate-400">Median: {stats.medianPackage}</p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Highest Package</span>
          <p className="text-3xl font-extrabold text-purple-400">{stats.highestPackage}</p>
          <p className="text-xs text-purple-300">NexusCloud & Google Offers</p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-1">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Recruiting Partners</span>
          <p className="text-3xl font-extrabold text-cyan-400">{stats.partnerCompanies}</p>
          <p className="text-xs text-slate-400">{stats.offersMade} Total Offers Issued</p>
        </div>
      </div>

      {/* Two Column Layout: Department Analytics + Top Candidates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Department Breakdown (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-400" />
              Branch Placement Rates & Average Salary
            </h2>
            <span className="text-xs text-slate-400">Class of 2026</span>
          </div>

          <div className="p-6 rounded-3xl bg-slate-900 border border-slate-800 space-y-5">
            {stats.departmentBreakdown.map((dept, index) => (
              <div key={index} className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                  <span className="font-bold text-white">{dept.dept}</span>
                  <div className="flex items-center gap-4 text-slate-400">
                    <span>Avg: <strong className="text-indigo-400">₹{dept.avgLpa} LPA</strong></span>
                    <span>Placed: <strong className="text-white">{dept.placed}/{dept.total}</strong></span>
                    <span className="font-bold text-emerald-400">{dept.rate}%</span>
                  </div>
                </div>
                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden flex">
                  <div
                    className="bg-gradient-to-r from-purple-500 to-indigo-500 h-2 rounded-full"
                    style={{ width: `${dept.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Active Job Drives List */}
          <div className="pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-indigo-400" />
                Active Campus Recruitment Drives
              </h2>
              <Link to="/placement/jobs" className="text-xs text-indigo-400 hover:underline font-semibold">
                Manage All Drives →
              </Link>
            </div>

            <div className="space-y-3">
              {activeJobs.slice(0, 3).map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <img src={job.logo} alt={job.company} className="w-10 h-10 rounded-xl object-cover" />
                    <div>
                      <h4 className="text-sm font-bold text-white">{job.title}</h4>
                      <p className="text-xs text-slate-400">{job.company} • {job.salary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end text-xs">
                    <span className="text-slate-400">
                      <strong className="text-white">{job.applicantsCount}</strong> Applied
                    </span>
                    <span className="text-indigo-400 font-semibold">
                      <strong className="text-indigo-300">{job.shortlistedCount}</strong> Shortlisted
                    </span>
                    <Link to={`/placement/rankings?job=${job.id}`}>
                      <Button variant="outline" size="sm">
                        View Rankings
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: AI Candidate Leaderboard */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Users className="w-5 h-5 text-cyan-400" />
              Top AI Matches
            </h2>
            <Link to="/placement/rankings" className="text-xs text-cyan-400 hover:underline font-semibold">
              All Rankings
            </Link>
          </div>

          <div className="p-5 rounded-3xl bg-slate-900 border border-slate-800 space-y-4">
            {topCandidates.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-2 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img src={c.avatar} alt={c.name} className="w-8 h-8 rounded-full object-cover" />
                    <div>
                      <p className="text-xs font-bold text-white">{c.name}</p>
                      <p className="text-[10px] text-slate-400">{c.department}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                    {c.matchScore}%
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-slate-900">
                  <span className="text-slate-400">CGPA: <strong className="text-white">{c.cgpa}</strong></span>
                  <span className="text-indigo-400 font-medium">{c.status}</span>
                </div>
              </div>
            ))}

            <Link to="/placement/rankings" className="block pt-2">
              <Button variant="secondary" size="sm" fullWidth icon={ArrowRight} iconPosition="right">
                Filter & Export Shortlists
              </Button>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}

export default PlacementDashboard;
