import { useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
  Award,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { mockRoadmap } from '../data/mockData';

export function LearningRoadmap() {
  const [phases, setPhases] = useState(mockRoadmap);
  const [expandedPhase, setExpandedPhase] = useState('phase_1');

  const toggleTopic = (phaseId, topicId) => {
    setPhases((prevPhases) =>
      prevPhases.map((phase) => {
        if (phase.id !== phaseId) return phase;

        const updatedTopics = phase.topics.map((t) =>
          t.id === topicId ? { ...t, completed: !t.completed } : t
        );

        const completedCount = updatedTopics.filter((t) => t.completed).length;
        const newProgress = Math.round((completedCount / updatedTopics.length) * 100);

        return {
          ...phase,
          topics: updatedTopics,
          progress: newProgress,
          status: newProgress === 100 ? 'Completed' : newProgress > 0 ? 'In Progress' : 'Upcoming',
        };
      })
    );
  };

  const totalTopics = phases.reduce((acc, p) => acc + p.topics.length, 0);
  const completedTopics = phases.reduce(
    (acc, p) => acc + p.topics.filter((t) => t.completed).length,
    0
  );
  const overallRoadmapProgress = Math.round((completedTopics / totalTopics) * 100);

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold mb-2">
            <MapPin className="w-3.5 h-3.5" />
            <span>Curated Career Milestone</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
            Adaptive Learning Roadmap
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Personalized, milestone-driven curriculum mapped directly from your skill gap diagnostic.
          </p>
        </div>

        {/* Global Progress Pill */}
        <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 px-4 py-2.5 rounded-2xl">
          <Award className="w-5 h-5 text-cyan-400" />
          <div>
            <span className="text-[11px] text-slate-400 block font-medium">Roadmap Progress</span>
            <span className="text-sm font-bold text-white">
              {overallRoadmapProgress}% ({completedTopics}/{totalTopics} Tasks)
            </span>
          </div>
        </div>
      </div>

      {/* Timeline Phases */}
      <div className="space-y-4">
        {phases.map((phase) => {
          const isExpanded = expandedPhase === phase.id;

          return (
            <div
              key={phase.id}
              className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden transition-all"
            >
              {/* Phase Header Bar */}
              <button
                type="button"
                onClick={() => setExpandedPhase(isExpanded ? null : phase.id)}
                className="w-full p-6 text-left flex items-start sm:items-center justify-between gap-4 hover:bg-slate-800/40 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center font-bold text-sm shrink-0">
                    P{phase.phaseNumber}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-white">{phase.title}</h3>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold border ${
                          phase.status === 'Completed'
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                            : phase.status === 'In Progress'
                            ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {phase.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-500" /> {phase.duration} • {phase.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden md:flex flex-col items-end">
                    <span className="text-xs font-bold text-cyan-400">{phase.progress}%</span>
                    <div className="w-24 bg-slate-800 rounded-full h-1.5 mt-1 overflow-hidden">
                      <div
                        className="bg-cyan-500 h-1.5 rounded-full"
                        style={{ width: `${phase.progress}%` }}
                      />
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-slate-400" />
                  )}
                </div>
              </button>

              {/* Collapsible Topics List */}
              {isExpanded && (
                <div className="p-6 pt-0 border-t border-slate-800/60 space-y-3 mt-4">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
                    Actionable Milestone Modules (Click to toggle complete)
                  </p>
                  {phase.topics.map((topic) => (
                    <div
                      key={topic.id}
                      onClick={() => toggleTopic(phase.id, topic.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        topic.completed
                          ? 'bg-emerald-950/20 border-emerald-500/30 text-slate-300'
                          : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {topic.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-600 shrink-0" />
                        )}
                        <span className={`text-xs sm:text-sm font-medium ${topic.completed ? 'line-through text-slate-400' : ''}`}>
                          {topic.title}
                        </span>
                      </div>

                      <span className="text-[11px] text-indigo-400 font-semibold flex items-center gap-1 hover:underline">
                        <BookOpen className="w-3.5 h-3.5" /> Tutorial & Code Lab
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default LearningRoadmap;
