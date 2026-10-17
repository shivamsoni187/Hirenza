import { useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import {
  Users,
  Search,
  Briefcase,
  Target,
  Download,
} from "lucide-react";
import Button from "../components/Button";
import { mockCandidates, mockJobs } from "../data/mockData";

export function CandidateRankings() {
  const [searchParams] = useSearchParams();
  const initialJobId = searchParams.get("job") || "job_01";

  const [selectedJobId, setSelectedJobId] = useState(initialJobId);
  const [candidates, setCandidates] = useState(mockCandidates);
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");

  const handleStatusChange = (candId, newStatus) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === candId ? { ...c, status: newStatus } : c))
    );
  };

  const filteredCandidates = candidates.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.department.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "All" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Users className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>AI Automated Talent Pipeline</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Candidate Leaderboard & Rankings
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Candidates ranked by multi-dimensional semantic vector compatibility against target job drives.
          </p>
        </div>

        <Button variant="secondary" icon={Download} onClick={() => alert("Exporting candidate shortlist CSV...")}>
          Export Verified Shortlist
        </Button>
      </div>

      {/* Target Drive & Filters Row */}
      <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Briefcase className="w-4 h-4 text-[#011940] shrink-0" />
          <span className="text-xs font-bold text-[#181818]">Active Drive:</span>
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-medium focus:outline-none focus:ring-2 focus:ring-[#011940]"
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
            <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search candidate name..."
              className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] font-medium focus:outline-none focus:ring-2 focus:ring-[#011940]"
          >
            <option value="All">All Statuses</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Interview Scheduled">Interview Scheduled</option>
            <option value="Under Review">Under Review</option>
          </select>
        </div>
      </div>

      {/* Candidate Rankings List / Table */}
      <div className="rounded-3xl bg-white border border-[#E2E8F0] shadow-sm overflow-hidden">
        <div className="divide-y divide-[#E2E8F0]">
          {filteredCandidates.map((candidate, idx) => (
            <div
              key={candidate.id}
              className="p-5 sm:p-6 hover:bg-slate-50/60 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
            >
              {/* Rank and Profile */}
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 rounded-xl bg-[#011940] text-[#FBB72E] flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                  #{idx + 1}
                </div>

                <img
                  src={candidate.avatar}
                  alt={candidate.name}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-[#E2E8F0]"
                />

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm sm:text-base font-bold text-[#181818]">{candidate.name}</h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#F5F7FB] border border-[#E2E8F0] text-[#011940] font-bold">
                      CGPA {candidate.cgpa}
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {candidate.department} • Applied {candidate.appliedDate}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {candidate.skills.map((skill, sIdx) => (
                      <span
                        key={sIdx}
                        className="text-[10px] px-2 py-0.5 rounded bg-[#F5F7FB] text-[#181818] border border-[#E2E8F0] font-medium"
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
                  <span className="text-[11px] text-[#64748B] block font-medium">AI Match Score</span>
                  <span className="text-lg font-black text-[#011940]">
                    {candidate.matchScore}%
                  </span>
                </div>

                {/* Status Switcher Dropdown */}
                <div>
                  <select
                    value={candidate.status}
                    onChange={(e) => handleStatusChange(candidate.id, e.target.value)}
                    className="bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-1.5 text-xs text-[#181818] font-semibold focus:outline-none focus:ring-2 focus:ring-[#011940] cursor-pointer"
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
