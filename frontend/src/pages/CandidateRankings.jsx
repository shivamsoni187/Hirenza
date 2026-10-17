import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  Users,
  Search,
  Briefcase,
  Target,
  Download,
} from 'lucide-react';
import Button from '../components/Button';
import { mockCandidates, mockJobs } from '../data/mockData';

export function CandidateRankings() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get('job') || 'job_01';

  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [candidates, setCandidates] = useState(mockCandidates);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const handleStatusChange = (candId, newStatus) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candId ? { ...c, status: newStatus } : c))
    );
  };

  const filteredCandidates = candidates.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.department.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold mb-2">
            <Users className="w-3.5 h-3.5" />
            <span>AI Automated Talent Pipeline</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Candidate Leaderboard & Rankings
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Candidates ranked by multi-dimensional semantic vector compatibility against target job drives.
          </p>
        </div>

        <Button variant="secondary" icon={Download} onClick={() => alert('Exporting candidate shortlist CSV...')}>
          Export Verified Shortlist
        </Button>
      </div>

      {/* Target Drive & Filters Row */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Briefcase className="w-4 h-4 text-purple-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-300">Active Drive:</span>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            {mockJobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title} ({j.company})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-purple-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-purple-500"
          >
            <option value="All">All Statuses</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Interview Scheduled">Interview Scheduled</option>
            <option value="Under Review">Under Review</option>
          </select>
        </div>
      </div>

      {/* Candidate Rankings List / Table */}
      <div className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden shadow-xl">
        <div className="divide-y divide-slate-800">
          {filteredCandidates.map((candidate, idx) => (
            <div
              key={candidate.id}
              className="p-5 sm:p-6 hover:bg-slate-800/40 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
            >
              {/* Rank and Profile */}
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center font-bold text-xs text-slate-300 shrink-0">
                  #{idx + 1}
                </div>

                <img
                  src={candidate.avatar}
                  alt={candidate.name}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-slate-800"
                />

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-white">{candidate.name}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                      CGPA {candidate.cgpa}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {candidate.department} • Applied {candidate.appliedDate}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {candidate.skills.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="text-[10px] px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Match Score & Actions */}
              <div className="flex items-center gap-6 w-full lg:w-auto justify-between lg:justify-end">
                <div className="text-left lg:text-right">
                  <span className="text-[11px] text-slate-400 block font-medium">AI Match Score</span>
                  <span className="text-lg font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                    {candidate.matchScore}%
                  </span>
                </div>

                {/* Status Switcher Dropdown */}
                <div>
                  <select
                    value={candidate.status}
                    onChange={(e) => handleStatusChange(candidate.id, e.target.value)}
                    className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white font-medium focus:outline-none focus:ring-2 focus:ring-purple-500 cursor-pointer"
                  >
                    <option value="Under Review">Under Review</option>
                    <option value="Shortlisted">Shortlisted</option>
                    <option value="Interview Scheduled">Interview Scheduled</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <Link to={`/placement/match-results?job=${selectedJobId}&candidate=${candidate.id}`}>
                  <Button variant="outline" size="sm" icon={Target}>
                    Full Audit
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default CandidateRankings;
