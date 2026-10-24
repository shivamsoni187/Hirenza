import { useState, useMemo, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Send,
  Lightbulb,
  RotateCcw,
  Check,
  Eye,
  EyeOff,
  ChevronRight,
  BookOpen,
  Award,
  ArrowRight,
  HelpCircle,
  Target,
  FileText,
} from "lucide-react";
import Button from "../components/Button";
import { api, isPlacementRole } from "../services/api";

// Question-specific heuristic evaluation rubrics
const QUESTION_RUBRICS = {
  q_1: {
    categoryType: "technical",
    keyConcepts: [
      { name: "ASGI / Event Loop", regex: /asgi|event\s*loop|starlette/i, weight: 25 },
      { name: "async / await (Non-blocking I/O)", regex: /async\s*def|await|non-blocking|concurren/i, weight: 25 },
      { name: "BackgroundTasks vs Celery", regex: /background\s*tasks|celery|in-process|distributed/i, weight: 25 },
      { name: "Queue / Persistence (Redis/RabbitMQ)", regex: /queue|redis|rabbitmq|persistent|retry/i, weight: 25 },
    ],
    strengthsHint: "Clear grasp of ASGI event loop mechanics and when to isolate asynchronous background jobs.",
    missingSuggestions: [
      "Highlight how CPU-bound tasks block the event loop without process pools.",
      "Mention connection pooling (e.g. AsyncPG) for high-concurrency database I/O.",
    ],
  },
  q_2: {
    categoryType: "system_design",
    keyConcepts: [
      { name: "Decoupled Pre-signed S3 Upload", regex: /s3|pre-signed|direct\s*upload|bucket/i, weight: 25 },
      { name: "Message Queues (SQS / Kafka)", regex: /sqs|kafka|queue|spike|decouple/i, weight: 25 },
      { name: "Auto-scaling OCR/Worker Cluster", regex: /worker|cluster|auto-scale|ocr|pypdf|extract/i, weight: 25 },
      { name: "Vector Indexing & Redis Caching", regex: /vector|embedding|pinecone|milvus|redis|cache/i, weight: 25 },
    ],
    strengthsHint: "Architected a decoupled, asynchronous ingestion pipeline resilient to burst traffic.",
    missingSuggestions: [
      "Mention rate limiting and retry backoff strategies for downstream vector databases.",
      "Consider multi-region upload acceleration for distributed candidate batches.",
    ],
  },
  q_3: {
    categoryType: "behavioral",
    keyConcepts: [
      { name: "Situation (Context & Bottleneck)", regex: /situation|context|project|behind|delay|problem/i, weight: 25 },
      { name: "Task (Objective & Responsibility)", regex: /task|objective|goal|deadline|needed\s*to/i, weight: 25 },
      { name: "Action (Proactive Steps & Communication)", regex: /action|sync|agreed|priorit|refactor|communicat/i, weight: 25 },
      { name: "Result (Measurable Outcome & Delivery)", regex: /result|deliver|outcome|completed|metric|success|days/i, weight: 25 },
    ],
    strengthsHint: "Well-structured response displaying accountability, proactive communication, and clear execution.",
    missingSuggestions: [
      "Quantify your final results with concrete metrics (e.g. days ahead of schedule, test coverage % achieved).",
      "Explain what process change was instituted to prevent recurrence in subsequent sprints.",
    ],
  },
  q_4: {
    categoryType: "frontend",
    keyConcepts: [
      { name: "Hooks & Component Model", regex: /hook|functional|declarative|state/i, weight: 25 },
      { name: "State Colocation & Tree Isolation", regex: /colocat|tree|re-evaluat|render/i, weight: 25 },
      { name: "Memoization (useMemo / useCallback)", regex: /usememo|usecallback|memo/i, weight: 25 },
      { name: "Code Splitting & Suspense / RSC", regex: /suspense|lazy|server\s*component|rsc|transition/i, weight: 25 },
    ],
    strengthsHint: "Comprehensive understanding of React render cycles and practical performance optimizations.",
    missingSuggestions: [
      "Distinguish between necessary memoization and premature optimization overhead.",
      "Mention profiling components using React DevTools Flamegraphs.",
    ],
  },
};

// Generic fallback rubric for newly added questions
const DEFAULT_RUBRIC = {
  categoryType: "general",
  keyConcepts: [
    { name: "Problem Definition & Context", regex: /problem|context|definition|objective/i, weight: 30 },
    { name: "Technical Solution & Architecture", regex: /solution|architecture|approach|pattern|tradeoff/i, weight: 40 },
    { name: "Verification & Edge Cases", regex: /test|edge\s*case|performance|scale|error/i, weight: 30 },
  ],
  strengthsHint: "Addressed core technical aspects with clear structural reasoning.",
  missingSuggestions: [
    "Include edge cases and potential failure modes in production.",
    "Elaborate on performance characteristics and architectural trade-offs.",
  ],
};

export function InterviewPrep() {
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState("All");
  const [expandedQuestion, setExpandedQuestion] = useState(null);
  const [revealedAnswers, setRevealedAnswers] = useState({});
  const [activePracticeId, setActivePracticeId] = useState(null);
  
  // Dynamic questions loaded from database API
  const [questions, setQuestions] = useState([]);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);

  // Per-question state storage so user drafts and evaluations persist across interactions
  const [userAnswers, setUserAnswers] = useState({});
  const [evaluations, setEvaluations] = useState({});
  const [evaluatingQuestionId, setEvaluatingQuestionId] = useState(null);
  const [validationErrors, setValidationErrors] = useState({});
  const [practicedQuestions, setPracticedQuestions] = useState({});

  const categories = ["All", "Technical", "System Design", "Behavioral", "Frontend"];
  const difficulties = ["All", "Easy", "Medium", "Hard"];

  const currentRole = api.auth.getRole() || "student";

  // Load questions and saved attempts from backend database API on category change
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      setIsLoadingQuestions(true);
      try {
        const cat = selectedCategory === "All" ? "all" : selectedCategory;
        const [liveQuestions, myAttempts] = await Promise.all([
          api.interviews.getQuestions(cat).catch(() => []),
          api.auth.isAuthenticated() ? api.interviews.getMyAttempts().catch(() => []) : Promise.resolve([]),
        ]);
        if (isMounted) {
          if (Array.isArray(liveQuestions)) {
            setQuestions(liveQuestions);
            if (liveQuestions.length > 0) {
              setExpandedQuestion((prev) => prev || liveQuestions[0].id);
            }
          }
          if (Array.isArray(myAttempts) && myAttempts.length > 0) {
            const answersMap = {};
            const evalsMap = {};
            const practicedMap = {};
            for (const att of myAttempts) {
              const qId = String(att.question_id);
              if (!answersMap[qId]) {
                answersMap[qId] = att.submitted_answer || "";
                practicedMap[qId] = true;
                const score = att.score ?? 75;
                evalsMap[qId] = {
                  rawScore: score,
                  scoreDisplay: `${score} / 100`,
                  verdict: att.strengths_feedback || "Previously recorded evaluation from database.",
                  strengths: att.strengths_feedback ? [att.strengths_feedback] : ["Answer submitted and persisted."],
                  improvements: att.improvements_feedback ? [att.improvements_feedback] : [],
                  evaluatedAt: att.created_at ? new Date(att.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Saved",
                };
              }
            }
            setUserAnswers((prev) => ({ ...answersMap, ...prev }));
            setEvaluations((prev) => ({ ...evalsMap, ...prev }));
            setPracticedQuestions((prev) => ({ ...practicedMap, ...prev }));
          }
        }
      } catch (err) {
        console.warn("Error loading interview questions from database:", err);
      } finally {
        if (isMounted) setIsLoadingQuestions(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, [selectedCategory]);

  // Filter questions by category and difficulty simultaneously
  const filteredQuestions = useMemo(() => {
    return questions.filter((q) => {
      const matchesCategory =
        selectedCategory === "All" ||
        q.category.toLowerCase().includes(selectedCategory.toLowerCase());

      const matchesDifficulty =
        selectedDifficulty === "All" ||
        q.difficulty.toLowerCase() === selectedDifficulty.toLowerCase();

      return matchesCategory && matchesDifficulty;
    });
  }, [questions, selectedCategory, selectedDifficulty]);

  // Session Statistics matching SkillGapAnalysis.jsx metric style
  const stats = useMemo(() => {
    const total = questions.length;
    const practicedCount = Object.keys(practicedQuestions).length;
    const scores = Object.values(evaluations).map((e) => e.rawScore).filter(Boolean);
    const avgScore = scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : null;
    const completionPercent = total > 0 ? Math.round((practicedCount / total) * 100) : 0;

    return { total, practicedCount, avgScore, completionPercent };
  }, [questions, practicedQuestions, evaluations]);


  // Toggle question accordion
  const handleToggleQuestion = (id) => {
    setExpandedQuestion((prev) => (prev === id ? null : id));
  };

  // Toggle reveal sample answer
  const handleToggleRevealAnswer = (id) => {
    setRevealedAnswers((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Update text input for a specific question
  const handleAnswerChange = (id, text) => {
    setUserAnswers((prev) => ({ ...prev, [id]: text }));
    if (validationErrors[id]) {
      setValidationErrors((prev) => ({ ...prev, [id]: null }));
    }
  };

  // Deterministic, explainable heuristic evaluator
  const handleEvaluateAnswer = (e, question) => {
    e.preventDefault();
    const answerText = (userAnswers[question.id] || "").trim();

    if (!answerText) {
      setValidationErrors((prev) => ({
        ...prev,
        [question.id]: "Please type your answer before submitting for evaluation.",
      }));
      return;
    }

    setEvaluatingQuestionId(question.id);
    setValidationErrors((prev) => ({ ...prev, [question.id]: null }));

    setTimeout(() => {
      const rubric = QUESTION_RUBRICS[question.id] || question.rubric || question.evaluation_rubric || DEFAULT_RUBRIC;
      const detectedConcepts = [];
      const missingConcepts = [];
      let totalConceptWeight = 0;

      const conceptsList = Array.isArray(rubric.keyConcepts) ? rubric.keyConcepts : [];
      conceptsList.forEach((concept) => {
        const cName = typeof concept === "string" ? concept : (concept.name || "");
        const cWeight = typeof concept === "object" && concept.weight ? concept.weight : 25;
        let cRegex = concept.regex;
        if (!cRegex && cName) {
          const significantWords = cName.replace(/[()/]/g, " ").trim().split(/\s+/).filter((w) => w.length > 3);
          const pattern = significantWords.length > 0 ? significantWords.join("|") : cName;
          try {
            cRegex = new RegExp(pattern, "i");
          } catch {
            cRegex = null;
          }
        }

        if (cRegex && cRegex.test(answerText)) {
          detectedConcepts.push(cName);
          totalConceptWeight += cWeight;
        } else {
          missingConcepts.push(cName);
        }
      });

      const wordCount = answerText.split(/\s+/).filter(Boolean).length;
      let lengthBonus = 0;
      if (wordCount >= 60) lengthBonus = 15;
      else if (wordCount >= 30) lengthBonus = 10;
      else if (wordCount >= 15) lengthBonus = 5;

      const baseScore = Math.min(95, Math.max(50, 45 + Math.round((totalConceptWeight / 100) * 40) + lengthBonus));

      let verdictText;
      if (baseScore >= 85) {
        verdictText = "Strong response! You clearly articulated the core architectural mechanisms and key requirements.";
      } else if (baseScore >= 70) {
        verdictText = "Solid foundational answer. Adding more specific architectural terminology and trade-offs will elevate your score.";
      } else {
        verdictText = "Introductory start. The response would benefit from deeper technical explanation and covering missing key concepts.";
      }

      const evalResult = {
        rawScore: baseScore,
        scoreDisplay: `${baseScore} / 100`,
        verdict: verdictText,
        strengths: [
          ...detectedConcepts.map((c) => `Demonstrated coverage of ${c}`),
          rubric.strengthsHint || "Addressed key concepts.",
        ].slice(0, 3),
        improvements: [
          ...missingConcepts.map((c) => `Consider elaborating on: ${c}`),
          ...(rubric.missingSuggestions || []),
        ].slice(0, 3),
        detectedConcepts,
        missingConcepts,
        evaluatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setEvaluations((prev) => ({ ...prev, [question.id]: evalResult }));
      setPracticedQuestions((prev) => ({ ...prev, [question.id]: true }));
      setEvaluatingQuestionId(null);

      // Persist attempt to backend database if valid UUID
      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(question.id));
      if (isUuid) {
        api.interviews
          .recordAttempt({
            questionId: question.id,
            studentAnswer: answerText,
            score: baseScore,
            feedback: `${verdictText} Evaluated score: ${baseScore}/100.`,
          })
          .catch((err) => console.warn("Failed to persist attempt:", err));
      }
    }, 700);
  };


  // Reset practice workspace for a question
  const handleResetPractice = (id) => {
    setUserAnswers((prev) => ({ ...prev, [id]: "" }));
    setEvaluations((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setValidationErrors((prev) => ({ ...prev, [id]: null }));
  };

  return (
    <div className="w-full max-w-[1536px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8 pb-16">
      
      {/* Page Header Area */}
      <div className="space-y-4">
        {/* Breadcrumb Navigation */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#64748B]">
          <Link to="/" className="hover:text-[#011940] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link
            to={isPlacementRole(currentRole) ? "/placement/dashboard" : "/student/dashboard"}
            className="hover:text-[#011940] transition-colors"
          >
            {isPlacementRole(currentRole) ? "Placement Portal" : "Student Dashboard"}
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="font-semibold text-[#011940]">Interview Preparation</span>
        </nav>

        {/* Page Header & Fast Actions */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-[#E2E8F0]">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#011940] tracking-tight">
              Interview Preparation
            </h1>
            <p className="text-sm text-[#64748B] mt-1">
              Master real technical, system design, and behavioral interview questions curated from Tier-1 campus placement drives.
            </p>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
            <Link to="/student/match-results" className="shrink-0">
              <Button variant="outline" size="sm">
                Match Report
              </Button>
            </Link>
            <Link to="/student/skill-gap" className="shrink-0">
              <Button variant="secondary" size="sm">
                Skill Gap Matrix
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Primary Session Diagnostics Card (Matches SkillGapAnalysis.jsx Benchmark Overview Card) */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-xs overflow-hidden">
        {/* Top Header & Core Metrics */}
        <div className="p-5 sm:p-6 border-b border-[#E2E8F0] bg-slate-50/60">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-[#011940]" /> Practice Session Diagnostics
              </span>
              <h2 className="text-xl font-bold text-[#011940] tracking-tight">
                Technical & Behavioral Simulator
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#64748B]">
                <span className="font-semibold text-[#181818]">Placement Drive Preparation</span>
                <span className="text-slate-300">•</span>
                <span>FastAPI Microservices, Distributed Systems & Behavioral STAR</span>
              </div>
            </div>

            {/* Practical Metric Tiles matching Hirenza standard */}
            <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full sm:w-auto shrink-0">
              <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 text-center shadow-2xs">
                <span className="text-xs text-[#64748B] block font-medium">Available</span>
                <span className="text-xl font-bold text-[#011940]">
                  {stats.total} Topics
                </span>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 text-center shadow-2xs">
                <span className="text-xs text-[#64748B] block font-medium">Practiced</span>
                <span className="text-xl font-bold text-amber-600">
                  {stats.practicedCount} / {stats.total}
                </span>
              </div>
              <div className="bg-white border border-[#E2E8F0] rounded-lg px-2.5 sm:px-4 py-2 sm:py-2.5 text-center shadow-2xs">
                <span className="text-xs text-[#64748B] block font-medium">Average Score</span>
                <span className="text-xl font-bold text-emerald-600">
                  {stats.avgScore ? `${stats.avgScore}%` : "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Split Narrative: Diagnostic Evaluation & Recommended Strategy */}
        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#011940] uppercase tracking-wider">
              <AlertCircle className="w-4 h-4 text-[#011940]" />
              <span>Session Readiness Evaluation</span>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed pt-1">
              {stats.practicedCount === 0
                ? "Begin by selecting an interview question below. Expand the card to practice drafting your answer and test your concept coverage."
                : `You have completed practice on ${stats.practicedCount} of ${stats.total} questions. Average technical readiness score is ${stats.avgScore}%.`}
            </p>
          </div>

          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-[#011940] uppercase tracking-wider">
              <Award className="w-4 h-4 text-emerald-600" />
              <span>Recommended Practice Strategy</span>
            </div>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed pt-1">
              Structure technical explanations with trade-offs and latency considerations. For behavioral questions, strictly apply the Situation-Task-Action-Result (STAR) format.
            </p>
          </div>
        </div>
      </div>

      {/* Filter Toolbar: Segmented Controls matching SkillGapAnalysis.jsx */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Category Segmented Control */}
        <div className="space-y-1.5">
          <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider block">
            Category
          </span>
          <div className="inline-flex flex-wrap bg-[#F1F5F9] p-0.5 rounded-lg border border-[#E2E8F0] text-xs">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-white text-[#011940] font-semibold shadow-2xs"
                    : "text-[#64748B] hover:text-[#011940]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Difficulty Segmented Control */}
        <div className="space-y-1.5 self-start md:self-auto">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#64748B] uppercase tracking-wider block">
              Difficulty
            </span>
            {(selectedCategory !== "All" || selectedDifficulty !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory("All");
                  setSelectedDifficulty("All");
                }}
                className="text-xs text-rose-600 hover:text-rose-700 font-medium underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
          <div className="inline-flex flex-wrap sm:flex-nowrap bg-[#F1F5F9] p-0.5 rounded-lg border border-[#E2E8F0] text-xs">
            {difficulties.map((diff) => (
              <button
                key={diff}
                type="button"
                onClick={() => setSelectedDifficulty(diff)}
                className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                  selectedDifficulty === diff
                    ? "bg-white text-[#011940] font-semibold shadow-2xs"
                    : "text-[#64748B] hover:text-[#011940]"
                }`}
              >
                {diff === "All" ? "All Levels" : diff}
              </button>
            ))}
          </div>
        </div>

      </div>

      {/* Empty State */}
      {filteredQuestions.length === 0 && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl p-12 text-center shadow-xs space-y-3">
          <HelpCircle className="w-10 h-10 text-slate-400 mx-auto" />
          <h3 className="text-base font-bold text-[#011940]">No questions match current filters</h3>
          <p className="text-xs sm:text-sm text-[#64748B] max-w-md mx-auto">
            No interview questions were found matching category "{selectedCategory}" with difficulty "{selectedDifficulty}".
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedCategory("All");
              setSelectedDifficulty("All");
            }}
          >
            Clear All Filters
          </Button>
        </div>
      )}

      {/* Unified Question List Container matching Hirenza lists */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl shadow-xs overflow-hidden">
        {/* Container Header */}
        <div className="p-4 sm:p-5 border-b border-[#E2E8F0] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/60">
          <div>
            <h3 className="text-base font-bold text-[#011940]">
              Curated Interview Questions ({filteredQuestions.length}){isLoadingQuestions ? " (Updating...)" : ""}
            </h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Practice questions with model answers, technical talking points, and heuristic diagnostics
            </p>
          </div>
          <span className="text-xs text-[#64748B]">
            Showing <strong className="text-[#181818]">{filteredQuestions.length}</strong> of {questions.length}
          </span>
        </div>

        {/* Questions Accordion with Dividers */}
        <div className="divide-y divide-[#E2E8F0]">
          {filteredQuestions.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <HelpCircle className="w-10 h-10 text-[#011940] mx-auto opacity-60" />
              <h4 className="text-base font-bold text-[#181818]">No Practice Questions Found</h4>
              <p className="text-xs text-[#64748B] max-w-sm mx-auto">
                No interview questions match the selected category & difficulty filters.
              </p>
            </div>
          ) : (
            filteredQuestions.map((q) => {
            const isExpanded = expandedQuestion === q.id;
            const isAnswerRevealed = Boolean(revealedAnswers[q.id]);
            const isPracticing = activePracticeId === q.id;
            const evaluation = evaluations[q.id];
            const isEvaluating = evaluatingQuestionId === q.id;
            const currentAnswer = userAnswers[q.id] || "";
            const wordCount = currentAnswer.trim() ? currentAnswer.trim().split(/\s+/).length : 0;
            const charCount = currentAnswer.length;
            const isPracticed = Boolean(practicedQuestions[q.id]);

            // Clean badge styling matching SkillGapAnalysis.jsx
            const difficultyBadgeStyle =
              q.difficulty === "Easy"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : q.difficulty === "Hard"
                ? "bg-rose-50 text-rose-700 border-rose-200"
                : "bg-amber-50 text-amber-700 border-amber-200";

            return (
              <div key={q.id} className="transition-colors">
                {/* Question Row Header Trigger */}
                <button
                  type="button"
                  onClick={() => handleToggleQuestion(q.id)}
                  aria-expanded={isExpanded}
                  aria-controls={`question-content-${q.id}`}
                  className="w-full text-left p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] px-2 py-0.5 rounded font-medium bg-slate-100 text-slate-700 border border-slate-200">
                        {q.category}
                      </span>
                      <span className={`text-[11px] px-2 py-0.5 rounded font-medium border ${difficultyBadgeStyle}`}>
                        {q.difficulty}
                      </span>
                      {isPracticed && (
                        <span className="text-[11px] px-2 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Practiced {evaluation ? `(${evaluation.scoreDisplay})` : ""}</span>
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm sm:text-base font-bold text-[#181818] leading-snug">
                      {q.question}
                    </h4>
                  </div>

                  <div className="shrink-0 pt-1 text-[#011940]">
                    {isExpanded ? (
                      <ChevronUp className="w-5 h-5 text-[#011940]" />
                    ) : (
                      <ChevronDown className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Expanded Details Area */}
                {isExpanded && (
                  <div id={`question-content-${q.id}`} className="px-4 sm:px-5 pb-5 pt-1 space-y-4 bg-white">
                    
                    {/* Model Answer & Architecture Panel */}
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 pb-1 border-b border-[#E2E8F0]">
                        <span className="text-xs font-bold text-[#011940] uppercase tracking-wider flex items-center gap-1.5">
                          <BookOpen className="w-3.5 h-3.5 text-[#011940]" /> Standard Model Answer & Architecture
                        </span>
                        <button
                          type="button"
                          onClick={() => handleToggleRevealAnswer(q.id)}
                          className="px-2.5 py-1 text-xs font-medium bg-white border border-[#CBD5E1] text-[#011940] hover:bg-slate-50 rounded shadow-2xs transition-colors cursor-pointer flex items-center gap-1"
                        >
                          {isAnswerRevealed ? (
                            <>
                              <EyeOff className="w-3.5 h-3.5 text-[#64748B]" /> Hide Sample Answer
                            </>
                          ) : (
                            <>
                              <Eye className="w-3.5 h-3.5 text-[#011940]" /> Reveal Sample Answer
                            </>
                          )}
                        </button>
                      </div>

                      {isAnswerRevealed ? (
                        <p className="text-xs sm:text-sm text-[#475569] leading-relaxed pt-1">
                          {q.modelAnswer}
                        </p>
                      ) : (
                        <div className="py-2 text-xs text-[#64748B]">
                          <p className="font-medium text-[#181818]">Sample answer hidden for self-assessment.</p>
                          <p className="text-[#64748B] mt-0.5">Click "Reveal Sample Answer" to inspect expected architecture details.</p>
                        </div>
                      )}
                    </div>

                    {/* Key Talking Points Rubric */}
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-2.5">
                      <span className="text-xs font-bold text-[#011940] uppercase tracking-wider flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> Key Talking Points For Maximum Score
                      </span>
                      <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs text-[#181818]">
                        {q.tips.map((tip, idx) => (
                          <li key={idx} className="flex items-start gap-2 bg-white p-2.5 rounded border border-[#E2E8F0]">
                            <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span className="leading-relaxed font-medium text-[#334155]">{tip}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Candidate Practice Response Section */}
                    <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <span className="text-xs font-bold text-[#011940] uppercase tracking-wider flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-[#011940]" /> Practice Your Response
                          </span>
                          <p className="text-xs text-[#64748B]">
                            Draft your response to test concept coverage against campus placement benchmarks.
                          </p>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2">
                          {isPracticing && (
                            <button
                              type="button"
                              onClick={() => handleResetPractice(q.id)}
                              className="text-xs text-[#64748B] hover:text-[#011940] flex items-center gap-1 font-medium px-2 py-1 rounded cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Reset
                            </button>
                          )}
                          {!isPracticing && (
                            <button
                              type="button"
                              onClick={() => setActivePracticeId(q.id)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#FBB72E] hover:bg-[#e5a525] text-[#181818] shadow-2xs transition-colors cursor-pointer"
                            >
                              {currentAnswer ? "Resume Practice Answer" : "Type Practice Answer & Get Feedback"}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Active Practice Workspace */}
                      {isPracticing && (
                        <form onSubmit={(e) => handleEvaluateAnswer(e, q)} className="space-y-3 pt-2">
                          <div className="space-y-1">
                            <label htmlFor={`answer-input-${q.id}`} className="sr-only">
                              Your practice answer for {q.question}
                            </label>
                            <textarea
                              id={`answer-input-${q.id}`}
                              rows={5}
                              value={currentAnswer}
                              onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                              placeholder="Type your structured explanation, technical architecture trade-offs, or STAR story here..."
                              className="w-full bg-white border border-[#CBD5E1] rounded-lg p-3 text-xs sm:text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940] leading-relaxed shadow-2xs"
                            />

                            <div className="flex flex-wrap items-center justify-between text-xs text-[#64748B] px-1 pt-0.5">
                              <span className="font-medium text-[#181818]">
                                {wordCount} words • {charCount} characters
                              </span>
                              <span className="text-[11px] text-[#64748B]">
                                Target: 40–80 words for technical questions; STAR framework for behavioral.
                              </span>
                            </div>

                            {validationErrors[q.id] && (
                              <div className="flex items-center gap-1.5 text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg mt-1">
                                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{validationErrors[q.id]}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-1">
                            <button
                              type="button"
                              onClick={() => setActivePracticeId(null)}
                              className="text-xs text-[#64748B] hover:text-[#011940] font-medium cursor-pointer"
                            >
                              Minimize Box
                            </button>

                            <Button
                              size="sm"
                              variant="primary"
                              type="submit"
                              isLoading={isEvaluating}
                              icon={Send}
                              disabled={isEvaluating}
                            >
                              Evaluate Answer
                            </Button>
                          </div>

                          {/* Evaluation Result Card */}
                          {evaluation && (
                            <div className="mt-3 p-4 rounded-lg bg-white border border-[#CBD5E1] space-y-3 shadow-2xs">
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0]">
                                <div>
                                  <span className="text-xs font-bold text-[#011940] uppercase tracking-wider block">
                                    Diagnostic Evaluation Result
                                  </span>
                                  <span className="text-[11px] text-[#64748B]">
                                    Simulated rubric check • Evaluated at {evaluation.evaluatedAt}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-[#64748B]">Readiness Score:</span>
                                  <span className="text-sm font-bold px-2.5 py-0.5 rounded bg-[#011940] text-white">
                                    {evaluation.scoreDisplay}
                                  </span>
                                </div>
                              </div>

                              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed font-medium">
                                {evaluation.verdict}
                              </p>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                                <div className="space-y-1.5 bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
                                  <span className="font-bold text-emerald-800 block flex items-center gap-1.5">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    Detected Concepts & Strengths:
                                  </span>
                                  <ul className="space-y-1 text-[#475569]">
                                    {evaluation.strengths.map((str, i) => (
                                      <li key={i} className="flex items-start gap-1.5">
                                        <span className="text-emerald-600 font-bold">•</span>
                                        <span>{str}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>

                                <div className="space-y-1.5 bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
                                  <span className="font-bold text-[#011940] block flex items-center gap-1.5">
                                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
                                    Recommended Refinements:
                                  </span>
                                  <ul className="space-y-1 text-[#475569]">
                                    {evaluation.improvements.map((imp, i) => (
                                      <li key={i} className="flex items-start gap-1.5">
                                        <span className="text-amber-500 font-bold">•</span>
                                        <span>{imp}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>

                              <div className="text-[11px] text-[#64748B] bg-slate-50 p-2.5 rounded border border-[#E2E8F0] leading-normal">
                                <strong>Demo Notice:</strong> Evaluation is generated locally via deterministic keyword and structure rubrics for student training. Results simulate campus placement benchmarks and are not automated recruiter decisions.
                              </div>

                              <div className="flex items-center justify-between pt-1">
                                <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Recorded in session diagnostics
                                </span>

                                <button
                                  type="button"
                                  onClick={() => {
                                    const el = document.getElementById(`answer-input-${q.id}`);
                                    if (el) {
                                      el.focus();
                                      el.scrollIntoView({ behavior: "smooth", block: "center" });
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white border border-[#CBD5E1] text-[#011940] hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3 text-[#64748B]" />
                                  <span>Revise Answer</span>
                                </button>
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
          }))}
        </div>
      </div>

      {/* Adaptive Roadmap Accelerator Banner (Matches SkillGapAnalysis.jsx exactly) */}
      <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-[#011940]">
            Ready to close the technical gaps identified in your interview sessions?
          </h3>
          <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
            Practice scheduled coding milestones and hands-on capstones in the Adaptive Learning Roadmap.
          </p>
        </div>

        <Link to="/student/roadmap" className="shrink-0">
          <Button variant="primary" size="md" icon={ArrowRight} iconPosition="right">
            Open Adaptive Learning Roadmap
          </Button>
        </Link>
      </div>

    </div>
  );
}

export default InterviewPrep;
