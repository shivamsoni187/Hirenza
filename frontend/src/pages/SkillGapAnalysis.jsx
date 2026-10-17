import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  PlusCircle,
  Briefcase,
} from 'lucide-react';
import Button from '../components/Button';
import { mockSkillGap, mockJobs } from '../data/mockData';

export function SkillGapAnalysis() {
  const [selectedJobId, setSelectedJobId] = useState('job_01');
  const selectedJob = mockJobs.find((j) => j.id === selectedJobId) || mockJobs[0];
  const [addedSkills, setAddedSkills] = useState({});

  const handleAddSkillToRoadmap = (skillName) => {
    setAddedSkills((prev) => ({ ...prev, [skillName]: true }));
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-400 text-xs font-semibold mb-2">
            <Compass className="w-3.5 h-3.5" />
            <span>AI Diagnostic Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Skill Gap Matrix & Diagnostics
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Compare your active resume profile against live campus recruitment requirements to identify high-impact learning targets.
          </p>
        </div>

        {/* Target Job Switcher */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 p-2 rounded-2xl">
          <Briefcase className="w-4 h-4 text-slate-400 ml-2" />
          <select
            value={selectedJobId}
            onChange={(e) => setSelectedJobId(e.target.value)}
            className="bg-transparent text-xs text-white font-medium focus:outline-none pr-3 cursor-pointer"
          >
            {mockJobs.map((job) => (
              <option key={job.id} value={job.id} className="bg-slate-900 text-white">
                {job.title} ({job.company})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Overview Diagnostic Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-purple-950/30 via-slate-900 to-indigo-950/30 border border-purple-500/20 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-purple-400">Target Role Benchmark</span>
            <h2 className="text-xl font-bold text-white mt-1">{selectedJob.title}</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              {selectedJob.company} • Benchmark Score: <span className="text-emerald-400 font-semibold">{selectedJob.matchScore}% Compatibility</span>
            </p>
          </div>

          <div className="flex gap-4">
            <div className="px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[11px] text-slate-400 block font-medium">Core Match</span>
              <span className="text-base font-bold text-emerald-400">92%</span>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-center">
              <span className="text-[11px] text-slate-400 block font-medium">Critical Gaps</span>
              <span className="text-base font-bold text-amber-400">2 Skills</span>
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
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Identified Skill Gaps ({mockSkillGap.gapSkills.length})
            </h3>
            <span className="text-xs text-slate-400">Ranked by hiring impact</span>
          </div>

          <div className="space-y-3">
            {mockSkillGap.gapSkills.map((gap, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-amber-500/30 transition-all space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-white">{gap.name}</h4>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 font-semibold inline-block mt-1">
                      {gap.priority} Priority • {gap.impact}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddSkillToRoadmap(gap.name)}
                    disabled={addedSkills[gap.name]}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                      addedSkills[gap.name]
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                    }`}
                  >
                    {addedSkills[gap.name] ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" /> Added to Roadmap
                      </>
                    ) : (
                      <>
                        <PlusCircle className="w-3.5 h-3.5" /> Add to Roadmap
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-slate-400">
                    <span>Your Estimated Level: {gap.current}%</span>
                    <span>Industry Requirement: {gap.required}%</span>
                  </div>
                  <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden flex">
                    <div
                      className="bg-amber-400 h-2 rounded-full"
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
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              Verified Competencies ({mockSkillGap.strongSkills.length})
            </h3>
            <span className="text-xs text-slate-400">Confirmed by resume</span>
          </div>

          <div className="space-y-3">
            {mockSkillGap.strongSkills.map((item, index) => (
              <div
                key={index}
                className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">{item.name}</h4>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold">
                    {item.status} ({item.proficiency}%)
                  </span>
                </div>

                <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-emerald-500 h-2 rounded-full"
                    style={{ width: `${item.proficiency}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Quick CTA to roadmap */}
          <div className="p-5 rounded-2xl bg-indigo-950/40 border border-indigo-900/40 text-center space-y-3">
            <p className="text-xs text-indigo-300">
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
