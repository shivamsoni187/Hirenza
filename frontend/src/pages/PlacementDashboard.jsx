import { Link } from "react-router-dom";
import {
  Briefcase,
  Users,
  PlusCircle,
  ArrowRight,
  Sparkles,
  BarChart3,
} from "lucide-react";
import Button from "../components/Button";
import { mockPlacementStats, mockJobs, mockCandidates } from "../data/mockData";

export function PlacementDashboard() {
  const stats = mockPlacementStats;
  const activeJobs = mockJobs;
  const topCandidates = mockCandidates.slice(0, 4);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>Placement & Corporate Relations Cell</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Campus Placement Command Hub
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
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
        <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-1">
          <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Placement Rate</span>
          <p className="text-3xl font-extrabold text-[#011940]">{stats.placementRate}%</p>
          <p className="text-xs text-emerald-700 font-semibold">{stats.placedStudents} / {stats.registeredStudents} Placed</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-1">
          <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Average Package</span>
          <p className="text-3xl font-extrabold text-[#011940]">{stats.averagePackage}</p>
          <p className="text-xs text-[#64748B]">Median: {stats.medianPackage}</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-1">
          <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Highest Package</span>
          <p className="text-3xl font-extrabold text-[#011940]">{stats.highestPackage}</p>
          <p className="text-xs text-[#64748B]">NexusCloud & Google Offers</p>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-1">
          <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider">Recruiting Partners</span>
          <p className="text-3xl font-extrabold text-[#011940]">{stats.partnerCompanies}</p>
          <p className="text-xs text-[#64748B]">{stats.offersMade} Total Offers Issued</p>
        </div>
      </div>

      {/* Two Column Layout: Department Analytics + Top Candidates */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Department Breakdown (2 cols) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#011940]" />
              Branch Placement Rates & Average Salary
            </h2>
            <span className="text-xs text-[#64748B] font-medium">Class of 2026</span>
          </div>

          <div className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-5">
            {stats.departmentBreakdown.map((dept, index) => (
              <div key={index} className="space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
                  <span className="font-bold text-[#181818]">{dept.dept}</span>
                  <div className="flex items-center gap-4 text-[#64748B]">
                    <span>Avg: <strong className="text-[#011940] font-bold">₹{dept.avgLpa} LPA</strong></span>
                    <span>Placed: <strong className="text-[#181818]">{dept.placed}/{dept.total}</strong></span>
                    <span className="font-bold text-emerald-700">{dept.rate}%</span>
                  </div>
                </div>
                <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden flex">
                  <div
                    className="bg-[#011940] h-2 rounded-full"
                    style={{ width: `${dept.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Active Job Drives List */}
          <div className="pt-4 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-[#011940]" />
                Active Campus Recruitment Drives
              </h2>
              <Link to="/placement/jobs" className="text-xs text-[#011940] hover:underline font-bold">
                Manage All Drives →
              </Link>
            </div>

            <div className="space-y-3">
              {activeJobs.slice(0, 3).map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:border-[#CBD5E1] transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3">
                    <img src={job.logo} alt={job.company} className="w-10 h-10 rounded-xl object-cover ring-1 ring-[#E2E8F0]" />
                    <div>
                      <h4 className="text-sm font-bold text-[#181818]">{job.title}</h4>
                      <p className="text-xs text-[#64748B]">{job.company} • {job.salary}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end text-xs">
                    <span className="text-[#64748B]">
                      <strong className="text-[#181818]">{job.applicantsCount}</strong> Applied
                    </span>
                    <span className="text-[#011940] font-semibold">
                      <strong className="text-[#011940]">{job.shortlistedCount}</strong> Shortlisted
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
            <h2 className="text-lg font-bold text-[#011940] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#011940]" />
              Top AI Matches
            </h2>
            <Link to="/placement/rankings" className="text-xs text-[#011940] hover:underline font-bold">
              All Rankings
            </Link>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm space-y-4">
            {topCandidates.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl bg-[#F5F7FB] border border-[#E2E8F0] space-y-2 hover:border-[#CBD5E1] transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <img src={c.avatar} alt={c.name} className="w-8 h-8 rounded-full object-cover ring-1 ring-[#E2E8F0]" />
                    <div>
                      <p className="text-xs font-bold text-[#181818]">{c.name}</p>
                      <p className="text-[10px] text-[#64748B]">{c.department}</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40">
                    {c.matchScore}%
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-[#E2E8F0]">
                  <span className="text-[#64748B]">CGPA: <strong className="text-[#181818]">{c.cgpa}</strong></span>
                  <span className="text-[#011940] font-semibold">{c.status}</span>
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
