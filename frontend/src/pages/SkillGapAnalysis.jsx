import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Compass,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Briefcase,
  PlusCircle,
} from "lucide-react";
import Button from "../components/Button";
import { mockSkillGap, mockJobs } from "../data/mockData";

export function SkillGapAnalysis() {
  const [selectedJobId, setSelectedJobId] = useState("job-1");
  const [addedSkills, setAddedSkills] = useState({});

  const selectedJob = mockJobs.find((j) => j.id === selectedJobId) || mockJobs[0];

  const handleAddSkillToRoadmap = (skillName) => {
    setAddedSkills((prev) => ({ ...prev, [skillName]: true }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <Compass className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>AI Diagnostic Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Skill Gap Matrix & Diagnostics
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Compare your active resume profile against live campus recruitment requirements to identify high-impact learning targets.
          </p>
        </div>

        {/* Target Job Switcher */}
        <div className="flex items-center gap-2 bg-white border border-[#E2E8F0] shadow-sm p-2 rounded-2xl">
          <Briefcase className="w-4 h-4 text-[#011940] ml-2" />
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="bg-transparent text-xs text-[#181818] font-semibold focus:outline-none pr-3 cursor-pointer"
          >
            {mockJobs.map((job) => (
              <option key={job.id} value={job.id} className="bg-white text-[#181818]">
                {job.title} ({job.company})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overview Diagnostic Card - Midnight Navy Brand Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#011940] text-white border border-[#0f2d5c] shadow-lg space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-[#0f2d5c]">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#FBB72E]">Target Role Benchmark</span>
            <h2 className="text-xl font-bold text-white mt-1">{selectedJob.title}</h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {selectedJob.company} • Benchmark Score: <span className="text-[#FBB72E] font-semibold">{selectedJob.matchScore}% Compatibility</span>
            </p>
          </div>

          <div className="flex gap-4">
            <div className="px-4 py-2.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
              <span className="text-[11px] text-slate-300 block font-medium">Core Match</span>
              <span className="text-base font-bold text-[#FBB72E]">92%</span>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] text-center">
              <span className="text-[11px] text-slate-300 block font-medium">Critical Gaps</span>
              <span className="text-base font-bold text-[#FBB72E]">2 Skills</span>
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {mockSkillGap.summary}
        </p>
      </div>

      {/* Dual Columns: Strong Proficiencies vs Identified Skill Gaps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Identified Gaps (Actionable) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#FBB72E]" />
              Identified Skill Gaps ({mockSkillGap.gapSkills.length})
            </h3>
            <span className="text-xs text-[#64748B]">Ranked by hiring impact</span>
          </div>

          <div className="space-y-3">
            {mockSkillGap.gapSkills.map((gap, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm hover:border-[#CBD5E1] transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-[#181818]">{gap.name}</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40 font-bold inline-block mt-1">
                      {gap.priority} Priority • {gap.impact}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddSkillToRoadmap(gap.name)}
                    disabled={addedSkills[gap.name]}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                      addedSkills[gap.name]
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-300"
                        : "bg-[#FBB72E] hover:bg-[#e5a525] text-[#181818] shadow-sm"
                    }`}
                  >
                    {addedSkills[gap.name] ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Added to Roadmap
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-3.5 h-3.5" /> Add to Roadmap
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-[#64748B]">
                    <span>Your Estimated Level: {gap.current}%</span>
                    <span>Industry Requirement: {gap.required}%</span>
                  </div>
                  <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden flex">
                    <div
                      className="bg-[#FBB72E] h-2 rounded-full"
                      style={{ width: `${gap.current}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verified Strong Competencies */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-[#011940] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Verified Competencies ({mockSkillGap.strongSkills.length})
            </h3>
            <span className="text-xs text-[#64748B]">Confirmed by resume</span>
          </div>

          <div className="space-y-3">
            {mockSkillGap.strongSkills.map((item, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#181818]">{item.name}</h4>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {item.status} ({item.proficiency}%)
                  </span>
                </div>

                <div className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full"
                    style={{ width: `${item.proficiency}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Quick CTA to roadmap */}
          <div className="p-5 rounded-2xl bg-[#011940] border border-[#0f2d5c] text-center space-y-3 shadow-md">
            <p className="text-xs text-slate-200 font-medium">
              Ready to turn these diagnostics into an active study schedule?
            </p>
            <Link to="/student/roadmap" className="inline-block">
              <Button variant="primary" size="sm" icon={ArrowRight} iconPosition="right">
                Open Adaptive Learning Roadmap
              </Button>
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}

export default SkillGapAnalysis;
