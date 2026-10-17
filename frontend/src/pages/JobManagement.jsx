import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Briefcase,
  PlusCircle,
  Search,
  Users,
  X,
} from "lucide-react";
import Button from "../components/Button";
import { mockJobs } from "../data/mockData";

export function JobManagement() {
  const [jobs, setJobs] = useState(mockJobs);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterCategory, setFilterCategory] = useState("All");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // New Job Form State
  const [newJob, setNewJob] = useState({
    title: "",
    company: "",
    location: "Bengaluru, India",
    salary: "₹15 - ₹20 LPA",
    type: "Full-Time",
    category: "Software Development",
    deadline: "2026-12-15",
    minCgpa: 7.5,
    skillsRequired: "React, FastAPI, Python, PostgreSQL",
    description: "",
  });

  const categories = ["All", "Software Development", "Artificial Intelligence", "Fintech", "Cloud Engineering"];

  const filteredJobs = jobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCat = filterCategory === "All" || job.category === filterCategory;
    return matchesSearch && matchesCat;
  });

  const handleCreateJob = (e) => {
    e.preventDefault();
    const created = {
      id: `job_${Date.now()}`,
      title: newJob.title,
      company: newJob.company,
      logo: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=80&auto=format&fit=crop&q=80",
      location: newJob.location,
      salary: newJob.salary,
      type: newJob.type,
      category: newJob.category,
      deadline: newJob.deadline,
      applicantsCount: 0,
      shortlistedCount: 0,
      status: "Active",
      skillsRequired: newJob.skillsRequired.split(",").map((s) => s.trim()),
      description: newJob.description,
      minCgpa: parseFloat(newJob.minCgpa),
    };

    setJobs([created, ...jobs]);
    setIsModalOpen(false);
    setNewJob({
      title: "",
      company: "",
      location: "Bengaluru, India",
      salary: "₹15 - ₹20 LPA",
      type: "Full-Time",
      category: "Software Development",
      deadline: "2026-12-15",
      minCgpa: 7.5,
      skillsRequired: "React, FastAPI, Python, PostgreSQL",
      description: "",
    });
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Briefcase className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>Corporate Recruitment Drives</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Campus Job Drives & Eligibility
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Publish on-campus drives, define eligibility parameters, and track real-time student applications.
          </p>
        </div>

        <Button variant="primary" icon={PlusCircle} onClick={() => setIsModalOpen(true)}>
          Post New Campus Drive
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search roles or companies..."
            className="w-full bg-white border border-[#E2E8F0] shadow-sm rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFilterCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                filterCategory === cat
                  ? "bg-[#011940] text-white shadow-sm"
                  : "bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#011940] hover:bg-slate-50"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Jobs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredJobs.map((job) => (
          <div
            key={job.id}
            className="p-6 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm hover:border-[#CBD5E1] transition-all flex flex-col justify-between gap-6"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={job.logo}
                    alt={job.company}
                    className="w-12 h-12 rounded-2xl object-cover ring-1 ring-[#E2E8F0]"
                  />
                  <div>
                    <h3 className="text-base font-bold text-[#181818]">{job.title}</h3>
                    <p className="text-xs text-[#64748B] font-medium">
                      {job.company} • <span className="text-[#011940] font-bold">{job.salary}</span>
                    </p>
                  </div>
                </div>

                <span
                  className={`text-[10px] px-2.5 py-1 rounded-full font-bold border ${
                    job.status === "Active"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-[#FBB72E]/20 text-[#181818] border-[#FBB72E]/40"
                  }`}
                >
                  {job.status}
                </span>
              </div>

              <p className="text-xs text-[#64748B] line-clamp-2 leading-relaxed">
                {job.description}
              </p>

              <div className="flex flex-wrap gap-1.5 pt-1">
                {job.skillsRequired.map((skill, idx) => (
                  <span
                    key={idx}
                    className="text-[10px] px-2 py-0.5 rounded bg-[#F5F7FB] text-[#181818] border border-[#E2E8F0] font-medium"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#E2E8F0] flex items-center justify-between text-xs">
              <div className="flex items-center gap-3 text-[#64748B]">
                <span>
                  <strong className="text-[#181818]">{job.applicantsCount}</strong> Applied
                </span>
                <span>•</span>
                <span>Min CGPA: <strong className="text-[#181818]">{job.minCgpa}</strong></span>
              </div>

              <div className="flex gap-2">
                <Link to={`/placement/rankings?job=${job.id}`}>
                  <Button variant="secondary" size="sm" icon={Users}>
                    Rankings
                  </Button>
                </Link>
                <Link to={`/student/match-results?job=${job.id}`}>
                  <Button variant="outline" size="sm">
                    AI Match
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Create New Job Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#011940]/60 backdrop-blur-sm">
          <div className="w-full max-w-lg bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-[#181818]">
            <div className="flex items-center justify-between pb-4 border-b border-[#E2E8F0]">
              <h3 className="text-lg font-bold text-[#011940]">Create New Campus Job Drive</h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-[#64748B] hover:text-[#181818]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">Job Title</label>
                  <input
                    type="text"
                    required
                    value={newJob.title}
                    onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                    placeholder="e.g. SDE-1 Backend"
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={newJob.company}
                    onChange={(e) => setNewJob({ ...newJob, company: e.target.value })}
                    placeholder="e.g. Acme Corp"
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">Salary Package (CTC)</label>
                  <input
                    type="text"
                    required
                    value={newJob.salary}
                    onChange={(e) => setNewJob({ ...newJob, salary: e.target.value })}
                    placeholder="e.g. ₹18 - ₹24 LPA"
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1">Min CGPA</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={newJob.minCgpa}
                    onChange={(e) => setNewJob({ ...newJob, minCgpa: e.target.value })}
                    placeholder="7.5"
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">Required Skills (Comma separated)</label>
                <input
                  type="text"
                  required
                  value={newJob.skillsRequired}
                  onChange={(e) => setNewJob({ ...newJob, skillsRequired: e.target.value })}
                  placeholder="React, Python, FastAPI, Docker"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1">Role Description</label>
                <textarea
                  rows={3}
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  placeholder="Outline key responsibilities and expectations..."
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl p-3 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <Button variant="ghost" size="sm" onClick={() => setIsModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Publish Job Drive
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default JobManagement;
