import { useState } from 'react';
import {
  Bot,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Send,
  Lightbulb,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import Button from '../components/Button';
import { mockInterviewQuestions } from '../data/mockData';

export function InterviewPrep() {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [expandedQuestion, setExpandedQuestion] = useState('q_1');
  const [userAnswer, setUserAnswer] = useState('');
  const [activePracticeId, setActivePracticeId] = useState(null);
  const [aiFeedback, setAiFeedback] = useState(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  const categories = ['All', 'Technical', 'System Design', 'Behavioral', 'Frontend'];

  const filteredQuestions = mockInterviewQuestions.filter((q) => {
    if (selectedCategory === 'All') return true;
    return q.category.toLowerCase().includes(selectedCategory.toLowerCase());
  });

  const handleEvaluateAnswer = (e) => {
    e.preventDefault();
    if (!userAnswer.trim()) return;

    setIsEvaluating(true);
    setTimeout(() => {
      setAiFeedback({
        score: '88 / 100',
        verdict: 'Strong answer! You clearly articulated ASGI event loop mechanics.',
        pros: [
          'Correctly referenced async def vs non-blocking I/O operations',
          'Good distinction between in-memory BackgroundTasks and Celery',
        ],
        improvements: [
          'Mention how event loop thread starvation happens with CPU-heavy tasks',
          'Add a note on connection pool sizing for AsyncPG',
        ],
      });
      setIsEvaluating(false);
    }, 800);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-12">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold mb-2">
          <Bot className="w-3.5 h-3.5" />
          <span>AI Interview Coach</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Campus Interview Question Bank & Practice Simulator
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Master real interview questions compiled from past recruitment rounds at top product companies.
        </p>
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              selectedCategory === cat
                ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-white hover:bg-slate-800'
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
              className="rounded-3xl bg-slate-900 border border-slate-800 overflow-hidden transition-all"
            >
              <div
                onClick={() => setExpandedQuestion(isExpanded ? null : q.id)}
                className="p-6 cursor-pointer flex items-start justify-between gap-4 hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                      {q.category}
                    </span>
                    <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      {q.difficulty}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white leading-snug">{q.question}</h3>
                </div>

                <div className="shrink-0 text-slate-400">
                  {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                </div>
              </div>

              {isExpanded && (
                <div className="p-6 pt-0 border-t border-slate-800/60 space-y-6 mt-2">
                  {/* Model Answer Box */}
                  <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800/80 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-bold text-indigo-400 uppercase tracking-wider">
                      <Sparkles className="w-4 h-4" /> AI Model Answer & Architecture
                    </div>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-mono">
                      {q.modelAnswer}
                    </p>
                  </div>

                  {/* Key Talking Points */}
                  <div className="space-y-2">
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-400" /> Key Talking Points For Maximum Score
                    </span>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300">
                      {q.tips.map((tip, idx) => (
                        <li key={idx} className="flex items-center gap-2 bg-slate-950/60 p-2.5 rounded-xl border border-slate-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Live Practice Box */}
                  <div className="pt-2 border-t border-slate-800">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                        <Bot className="w-4 h-4 text-cyan-400" /> Practice Your Response
                      </span>
                      {activePracticeId === q.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setUserAnswer('');
                            setAiFeedback(null);
                          }}
                          className="text-[11px] text-slate-500 hover:text-slate-300 flex items-center gap-1"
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
                          setUserAnswer('');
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
                          className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-4 text-xs sm:text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500"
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
                          <div className="p-4 rounded-2xl bg-slate-950 border border-emerald-500/30 space-y-3 mt-3">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-white flex items-center gap-2">
                                <Sparkles className="w-4 h-4 text-emerald-400" /> Evaluation Result
                              </span>
                              <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                                {aiFeedback.score}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300">{aiFeedback.verdict}</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] pt-1">
                              <div>
                                <span className="font-semibold text-emerald-400 block mb-1">Strengths:</span>
                                {aiFeedback.pros.map((p, i) => (
                                  <p key={i} className="text-slate-400">• {p}</p>
                                ))}
                              </div>
                              <div>
                                <span className="font-semibold text-amber-400 block mb-1">Improvement Areas:</span>
                                {aiFeedback.improvements.map((im, i) => (
                                  <p key={i} className="text-slate-400">• {im}</p>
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
