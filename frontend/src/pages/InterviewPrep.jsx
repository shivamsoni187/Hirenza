import { useState } from "react";
import {
  Bot,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Send,
  Lightbulb,
  CheckCircle2,
  RotateCcw,
} from "lucide-react";
import Button from "../components/Button";
import { mockInterviewQuestions } from "../data/mockData";

export function InterviewPrep() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [expandedQuestion, setExpandedQuestion] = useState("q_1");
  const [userAnswer, setUserAnswer] = useState("");
  const [activePracticeId, setActivePracticeId] = useState(null);
  const [aiFeedback, setAiFeedback] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const categories = ["All", "Technical", "System Design", "Behavioral", "Frontend"];

  const filteredQuestions = mockInterviewQuestions.filter((q) => {
    if (selectedCategory === "All") return true;
    return q.category.toLowerCase().includes(selectedCategory.toLowerCase());
  });

  const handleEvaluateAnswer = (e) => {
    e.preventDefault();
    if (!userAnswer.trim()) return;

    setIsEvaluating(true);
    setTimeout(() => {
      setAiFeedback({
        score: "88 / 100",
        verdict: "Strong answer! You clearly articulated ASGI event loop mechanics.",
        pros: [
          "Correctly referenced async def vs non-blocking I/O operations",
          "Good distinction between in-memory BackgroundTasks and Celery",
        ],
        improvements: [
          "Mention how event loop thread starvation happens with CPU-heavy tasks",
          "Add a note on connection pool sizing for AsyncPG",
        ],
      });
      setIsEvaluating(false);
    }, 800);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#011940]/10 border border-[#011940]/20 text-[#011940] text-xs font-semibold mb-2">
          <Bot className="w-3.5 h-3.5 text-[#FBB72E]" />
          <span>AI Interview Coach</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
          Interactive Technical Interview Simulator
        </h1>
        <p className="text-sm text-[#64748B] mt-1">
          Master real technical and behavioral interview questions curated from Tier-1 recruitment drives with instant LLM evaluation.
        </p>
      </div>

      {/* Categories Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              selectedCategory === cat
                ? "bg-[#011940] text-white shadow-sm"
                : "bg-white border border-[#E2E8F0] text-[#64748B] hover:text-[#011940] hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Question Cards */}
      <div className="space-y-4">
        {filteredQuestions.map((q) => {
          const isExpanded = expandedQuestion === q.id;

          return (
            <div
              key={q.id}
              className="rounded-3xl bg-white border border-[#E2E8F0] shadow-sm overflow-hidden transition-all"
            >
              <div
                onClick={() => setExpandedQuestion(isExpanded ? null : q.id)}
                className="p-6 cursor-pointer flex items-start justify-between gap-4 hover:bg-slate-50/60 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-[#011940]/10 text-[#011940] border border-[#011940]/20">
                      {q.category}
                    </span>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40">
                      {q.difficulty}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#181818] leading-snug">{q.question}</h3>
                </div>

                <div className="shrink-0 text-[#011940]">
                  {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {isExpanded && (
                <div className="p-6 pt-0 border-t border-[#E2E8F0] space-y-6 mt-2">
                  {/* Model Answer Box - Midnight Navy Accent */}
                  <div className="p-5 rounded-2xl bg-[#011940] text-white border border-[#0f2d5c] space-y-3 shadow-md">
                    <div className="flex items-center gap-2 text-xs font-bold text-[#FBB72E] uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" /> AI Model Answer & Architecture
                    </div>
                    <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-mono">
                      {q.modelAnswer}
                    </p>
                  </div>

                  {/* Key Talking Points */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-[#011940] uppercase tracking-wider flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-[#FBB72E]" /> Key Talking Points For Maximum Score
                    </span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#181818]">
                      {q.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-center gap-2 bg-[#F5F7FB] p-2.5 rounded-xl border border-[#E2E8F0]">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#011940] shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Live Practice Box */}
                  <div className="pt-2 border-t border-[#E2E8F0]">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-[#181818] flex items-center gap-1.5">
                        <Bot className="w-4 h-4 text-[#011940]" /> Practice Your Response
                      </span>
                      {activePracticeId === q.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setUserAnswer("");
                            setAiFeedback(null);
                          }}
                          className="text-[11px] text-[#64748B] hover:text-[#011940] flex items-center gap-1 font-medium"
                        >
                          <RotateCcw className="w-3 h-3" /> Reset
                        </button>
                      )}
                    </div>

                    {activePracticeId !== q.id ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setActivePracticeId(q.id);
                          setUserAnswer("");
                          setAiFeedback(null);
                        }}
                      >
                        Type Practice Answer & Get AI Feedback
                      </Button>
                    ) : (
                      <form onSubmit={handleEvaluateAnswer} className="space-y-3">
                        <textarea
                          rows={4}
                          value={userAnswer}
                          onChange={(e) => setUserAnswer(e.target.value)}
                          placeholder="Type your explanation or structured STAR answer here..."
                          className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-2xl p-4 text-xs sm:text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940]"
                        />
                        <div className="flex justify-end gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            type="submit"
                            isLoading={isEvaluating}
                            icon={Send}
                            disabled={!userAnswer.trim()}
                          >
                            Evaluate with AI
                          </Button>
                        </div>

                        {aiFeedback && (
                          <div className="p-4 rounded-2xl bg-white border border-[#E2E8F0] shadow-sm space-y-3 mt-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-[#011940] flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-[#FBB72E]" /> Evaluation Result
                              </span>
                              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#181818] border border-[#FBB72E]/40">
                                {aiFeedback.score}
                              </span>
                            </div>
                            <p className="text-xs text-[#181818] font-medium">{aiFeedback.verdict}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] pt-1">
                              <div>
                                <span className="font-bold text-emerald-700 block mb-1">Strengths:</span>
                                {aiFeedback.pros.map((p, i) => (
                                  <p key={i} className="text-[#64748B]">• {p}</p>
                                ))}
                              </div>
                              <div>
                                <span className="font-bold text-[#011940] block mb-1">Improvement Areas:</span>
                                {aiFeedback.improvements.map((im, i) => (
                                  <p key={i} className="text-[#64748B]">• {im}</p>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </form>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default InterviewPrep;
