import { useState, useEffect } from "react";
import {
  MapPin,
  CheckCircle2,
  Circle,
  Clock,
  BookOpen,
  Award,
  ChevronDown,
  ChevronUp,
  Loader2,
} from "lucide-react";
import { api } from "../services/api";

export function LearningRoadmap() {
  const [phases, setPhases] = useState([]);
  const [expandedPhase, setExpandedPhase] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadRoadmap() {
      try {
        setIsLoading(true);
        const data = await api.students.getRoadmap();
        if (isMounted) {
          if (Array.isArray(data) && data.length > 0) {
            setPhases(data);
            setExpandedPhase(data[0].id);
          } else {
            setPhases([]);
          }
        }
      } catch (err) {
        console.warn("Could not load backend roadmap:", err);
        if (isMounted) setPhases([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    loadRoadmap();
    return () => {
      isMounted = false;
    };
  }, []);

  const toggleTopic = async (phaseId, topicId) => {
    const targetPhase = phases.find((p) => p.id === phaseId);
    const targetTopic = targetPhase?.topics.find((t) => t.id === topicId);
    if (!targetTopic) return;
    const nextCompleted = !targetTopic.completed;

    // Optimistic UI update
    setPhases((prevPhases) =>
      prevPhases.map((phase) => {
        if (phase.id !== phaseId) return phase;

        const updatedTopics = phase.topics.map((t) =>
          t.id === topicId ? { ...t, completed: nextCompleted } : t
        );

        const completedCount = updatedTopics.filter((t) => t.completed).length;
        const newProgress = Math.round((completedCount / updatedTopics.length) * 100);

        return {
          ...phase,
          topics: updatedTopics,
          progress: newProgress,
          status: newProgress === 100 ? "Completed" : newProgress > 0 ? "In Progress" : "Upcoming",
        };
      })
    );

    // Persist to backend if topic has valid UUID and user is logged in
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(topicId);
    if (isUuid && api.auth.isAuthenticated()) {
      try {
        await api.students.toggleTopicProgress(topicId, nextCompleted);
      } catch (err) {
        console.warn("Failed to persist topic progress to backend, reverting:", err);
        // Rollback
        setPhases((prevPhases) =>
          prevPhases.map((phase) => {
            if (phase.id !== phaseId) return phase;
            const revertedTopics = phase.topics.map((t) =>
              t.id === topicId ? { ...t, completed: !nextCompleted } : t
            );
            const compCount = revertedTopics.filter((t) => t.completed).length;
            const revProgress = Math.round((compCount / revertedTopics.length) * 100);
            return {
              ...phase,
              topics: revertedTopics,
              progress: revProgress,
              status: revProgress === 100 ? "Completed" : revProgress > 0 ? "In Progress" : "Upcoming",
            };
          })
        );
      }
    }
  };

  const totalTopics = phases.reduce((acc, p) => acc + (p.topics ? p.topics.length : 0), 0);
  const completedTopics = phases.reduce(
    (acc, p) => acc + (p.topics ? p.topics.filter((t) => t.completed).length : 0),
    0
  );
  const overallRoadmapProgress = totalTopics > 0 ? Math.round((completedTopics / totalTopics) * 100) : 0;

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
            <MapPin className="w-3.5 h-3.5 text-[#FBB72E]" />
            <span>Curated Career Milestone</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
            Adaptive Learning Roadmap
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Personalized, milestone-driven curriculum mapped directly from your skill gap diagnostic.
          </p>
        </div>

        {/* Global Progress Pill */}
        <div className="flex items-center gap-3 bg-white border border-[#E2E8F0] shadow-sm px-4 py-2.5 rounded-2xl">
          <Award className="w-5 h-5 text-[#FBB72E]" />
          <div>
            <span className="text-[11px] text-[#64748B] block font-medium">Roadmap Progress</span>
            <span className="text-sm font-bold text-[#011940]">
              {overallRoadmapProgress}% ({completedTopics}/{totalTopics} Tasks)
            </span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-[#E2E8F0] shadow-sm flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 text-[#011940] animate-spin" />
          <p className="text-sm text-[#64748B]">Loading your personalized learning roadmap...</p>
        </div>
      ) : phases.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-[#E2E8F0] shadow-sm space-y-3">
          <MapPin className="w-10 h-10 text-[#011940] mx-auto opacity-70" />
          <h3 className="text-base font-bold text-[#181818]">No Curriculum Roadmap Available</h3>
          <p className="text-xs text-[#64748B] max-w-md mx-auto">
            Learning roadmap phases will be populated once the placement curriculum or training milestones are configured.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {phases.map((phase) => {
            const isExpanded = expandedPhase === phase.id;

          return (
            <div
              key={phase.id}
              className="rounded-3xl bg-white border border-[#E2E8F0] shadow-sm overflow-hidden transition-all"
            >
              {/* Phase Header Bar */}
              <button
                type="button"
                onClick={() => setExpandedPhase(isExpanded ? null : phase.id)}
                className="w-full p-6 text-left flex items-start sm:items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="flex items-start sm:items-center gap-4">
                  <div className="w-10 h-10 rounded-2xl bg-[#011940] text-[#FBB72E] flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    P{phase.phaseNumber}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#181818]">{phase.title}</h3>
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          phase.status === "Completed"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : phase.status === "In Progress"
                            ? "bg-[#FBB72E]/20 text-[#181818] border-[#FBB72E]/40"
                            : "bg-slate-100 text-slate-600 border-slate-200 font-medium"
                        }`}
                      >
                        {phase.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-0.5 flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-[#64748B]" /> {phase.duration} • {phase.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <div className="hidden md:flex flex-col items-end">
                    <span className="text-xs font-bold text-[#011940]">{phase.progress}%</span>
                    <div className="w-24 bg-[#F5F7FB] border border-[#E2E8F0] rounded-full h-2 mt-1 overflow-hidden">
                      <div
                        className="bg-[#FBB72E] h-2 rounded-full"
                        style={{ width: `${phase.progress}%` }}
                      />
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-5 h-5 text-[#011940]" />
                  ) : (
                    <ChevronDown className="w-5 h-5 text-[#64748B]" />
                  )}
                </div>
              </button>

              {/* Collapsible Topics List */}
              {isExpanded && (
                <div className="p-6 pt-0 border-t border-[#E2E8F0] space-y-3 mt-4">
                  <p className="text-xs font-bold text-[#011940] uppercase tracking-wider mb-2">
                    Actionable Milestone Modules (Click to toggle complete)
                  </p>
                  {phase.topics.map((topic) => (
                    <div
                      key={topic.id}
                      onClick={() => toggleTopic(phase.id, topic.id)}
                      className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                        topic.completed
                          ? "bg-emerald-50/60 border-emerald-200 text-[#64748B]"
                          : "bg-[#F5F7FB] border-[#E2E8F0] hover:border-[#CBD5E1] text-[#181818]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {topic.completed ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 shrink-0" />
                        )}
                        <span className={`text-xs sm:text-sm font-medium ${topic.completed ? "line-through text-slate-400" : ""}`}>
                          {topic.title}
                        </span>
                      </div>

                      <span className="text-[11px] text-[#011940] font-bold flex items-center gap-1 hover:underline">
                        <BookOpen className="w-3.5 h-3.5 text-[#FBB72E]" /> Tutorial & Code Lab
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
}

export default LearningRoadmap;
