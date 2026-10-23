import { Link, useNavigate } from "react-router-dom";
import { api } from "../services/api";
import {
  Sparkles,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  FileSearch,
  MapPin,
  Bot,
  Briefcase,
  GraduationCap,
  ChevronRight,
  ShieldCheck,
  Building2,
  Users,
} from "lucide-react";
import Button from "../components/Button";

export function Landing() {
  const navigate = useNavigate();

  const handleStudentClick = () => {
    if (!api.auth.isAuthenticated()) {
      navigate("/login?role=student");
    } else {
      navigate("/student/dashboard");
    }
  };

  const handlePlacementClick = () => {
    if (!api.auth.isAuthenticated()) {
      navigate("/login?role=placement");
    } else {
      navigate("/placement/dashboard");
    }
  };

  const stats = [
    { label: "Placement Rate", value: "92.4%", change: "+14% YoY" },
    { label: "Hiring Partners", value: "168+", change: "Fortune 500 & Startups" },
    { label: "Average Package", value: "₹14.8 LPA", change: "Top tier offers" },
    { label: "Resume Match Accuracy", value: "98.2%", change: "Semantic AI engine" },
  ];

  const features = [
    {
      icon: FileSearch,
      title: "Deep Resume Intelligence",
      description: "Upload your resume in PDF/DOCX. Our parser extracts latent technical competencies, verified projects, and scores your ATS compatibility in seconds.",
    },
    {
      icon: TrendingUp,
      title: "Automated Skill Gap Analysis",
      description: "Pinpoint the exact technologies standing between you and your dream job. Compare your stack directly against live job descriptions.",
    },
    {
      icon: MapPin,
      title: "Actionable Learning Roadmaps",
      description: "Convert identified skill gaps into personalized, week-by-week learning pathways with curated tutorials, project milestones, and self-checks.",
    },
    {
      icon: Bot,
      title: "AI Mock Interview Simulator",
      description: "Practice real-world technical and behavioral questions curated by industry hiring managers, complete with instant AI feedback and scoring.",
    },
  ];

  return (
    <div className="relative overflow-hidden bg-[#F5F7FB] text-[#181818] min-h-screen">
      {/* Hero Section with Midnight Navy */}
      <section className="relative bg-[#011940] text-white pt-14 pb-20 sm:pt-16 lg:pt-20 lg:pb-28 px-4 sm:px-6 lg:px-8 overflow-hidden">
        {/* Background Ambient Glows */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] overflow-hidden pointer-events-none -z-0">
          <div className="absolute -top-32 left-1/4 w-96 h-96 bg-[#072658]/60 rounded-full blur-[128px]" />
          <div className="absolute top-10 right-1/4 w-96 h-96 bg-[#FBB72E]/10 rounded-full blur-[128px]" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto text-center">
          {/* Top Announcement Tag */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#00102b] border border-[#0f2d5c] text-xs text-slate-200 mb-10 sm:mb-12 shadow-inner hover:border-[#FBB72E]/40 transition-colors">
            <span className="flex h-2 w-2 rounded-full bg-[#FBB72E] animate-pulse" />
            <span className="font-semibold text-white">Hirenza</span>
            <span className="text-slate-500">•</span>
            <span>From Skills to Opportunities</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#FBB72E]" />
          </div>

          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1] mb-6">
            Bridge the Gap Between{" "}
            <span className="text-[#FBB72E]">
              Student Potential
            </span>{" "}
            and Dream Placements
          </h1>

          {/* Subhead */}
          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto mb-12 sm:mb-14 leading-relaxed font-normal">
            AI-Powered Campus Placement &amp; Career Intelligence Platform. Empowering students with AI resume parsing &amp; skill gap diagnostics, while providing placement cells with automated candidate rankings.
          </p>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-16">
            <Button
              size="lg"
              variant="primary"
              icon={GraduationCap}
              fullWidth
              className="sm:w-auto"
              onClick={handleStudentClick}
            >
              Student Workspace
            </Button>
            <Button
              size="lg"
              variant="secondary"
              icon={Briefcase}
              fullWidth
              className="sm:w-auto"
              onClick={handlePlacementClick}
            >
              Placement Cell Portal
            </Button>
          </div>

          {/* Hero Interactive Mock Preview Card */}
          <div className="max-w-4xl mx-auto rounded-3xl p-1 bg-gradient-to-b from-[#0f2d5c] to-transparent shadow-2xl">
            <div className="rounded-[22px] bg-[#00102b] border border-[#0f2d5c] p-6 sm:p-8 backdrop-blur-xl text-left">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-[#0f2d5c] gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-[#FBB72E]/20 border border-[#FBB72E]/40 flex items-center justify-center text-[#FBB72E]">
                    <Sparkles className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Live AI Match Simulator</h3>
                    <p className="text-xs text-slate-400">Real-time vector alignment between candidate resume and open campus drive</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[#FBB72E]/20 text-[#FBB72E] border border-[#FBB72E]/40 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" /> 94% Match Score
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                {/* Target Job */}
                <div className="p-4 rounded-xl bg-[#011940] border border-[#0f2d5c]">
                  <span className="text-[11px] font-semibold text-[#FBB72E] uppercase tracking-wider">Campus Opening</span>
                  <p className="text-sm font-bold text-white mt-1">SDE-1 (Full Stack Cloud)</p>
                  <p className="text-xs text-slate-300">NexusCloud • ₹18-24 LPA</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white border border-white/10">FastAPI</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white border border-white/10">React</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-white/10 text-white border border-white/10">PostgreSQL</span>
                  </div>
                </div>

                {/* Student Skills */}
                <div className="p-4 rounded-xl bg-[#011940] border border-[#0f2d5c]">
                  <span className="text-[11px] font-semibold text-[#FBB72E] uppercase tracking-wider">Extracted Student Skills</span>
                  <p className="text-sm font-bold text-white mt-1">Aarav Sharma (CGPA 8.9)</p>
                  <p className="text-xs text-emerald-400 font-medium">Tier-1 Placement Ready</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">React 19</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Python</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">Docker</span>
                  </div>
                </div>

                {/* Recommended Gap Fix */}
                <div className="p-4 rounded-xl bg-[#011940] border border-[#0f2d5c]">
                  <span className="text-[11px] font-semibold text-[#FBB72E] uppercase tracking-wider">Identified Skill Gap</span>
                  <p className="text-sm font-bold text-white mt-1">Docker Compose & Redis</p>
                  <p className="text-xs text-[#FBB72E] font-medium">+6% Boost Upon Completion</p>
                  <div className="mt-3">
                    <Link
                      to="/student/roadmap"
                      className="inline-flex items-center gap-1.5 text-xs text-[#FBB72E] font-semibold hover:underline"
                    >
                      View Customized Roadmap <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter Section */}
      <section className="border-y border-[#E2E8F0] bg-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((s, idx) => (
            <div key={idx} className="text-center sm:text-left">
              <p className="text-3xl sm:text-4xl font-extrabold text-[#011940] tracking-tight">{s.value}</p>
              <p className="text-sm font-bold text-[#181818] mt-1">{s.label}</p>
              <p className="text-xs font-semibold text-[#64748B] mt-0.5">{s.change}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features Grid */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-[#011940] bg-[#011940]/10 px-3 py-1 rounded-full border border-[#011940]/15">
            Comprehensive Suite
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#011940] mt-3">
            Engineered for Campus Placements at Scale
          </h2>
          <p className="text-base text-[#64748B] mt-3">
            Every tool students need to prepare and every utility placement officers need to drive 100% placement outcomes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div
                key={i}
                className="p-8 rounded-3xl bg-white border border-[#E2E8F0] shadow-sm hover:shadow-md hover:border-[#CBD5E1] transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-[#011940] flex items-center justify-center text-[#FBB72E] mb-5 shadow-sm">
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-[#011940] mb-2">{feat.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dual Persona Showcase */}
      <section id="universities" className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl bg-[#011940] border border-[#0f2d5c] p-8 sm:p-12 overflow-hidden relative shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#FBB72E]">For Universities & TPO Cells</span>
              <h2 className="text-3xl font-extrabold text-white mt-2 mb-4">
                Automate Shortlisting & Placement Analytics
              </h2>
              <p className="text-sm text-slate-300 mb-6 leading-relaxed">
                Save 120+ hours per hiring season. Hirenza automates candidate ranking, tracks eligibility rules, generates batch statistics, and provides verified shortlists directly to corporate recruiters.
              </p>
              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-[#FBB72E] shrink-0" />
                  <span>Rank candidates by real semantic skill match, not just GPA keywords</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-[#FBB72E] shrink-0" />
                  <span>Real-time department-wise placement and CTC salary distribution</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-[#FBB72E] shrink-0" />
                  <span>Integrated job drive management and status progression</span>
                </div>
              </div>
              <Button
                variant="primary"
                icon={ArrowRight}
                iconPosition="right"
                onClick={handlePlacementClick}
              >
                Access Placement Dashboard
              </Button>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-[#FBB72E]" />
                  <div>
                    <p className="text-sm font-semibold text-white">Active Recruitment Drives</p>
                    <p className="text-xs text-slate-400">Google, Microsoft, NexusCloud, PulsePay</p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-[#FBB72E]/20 text-[#FBB72E] border border-[#FBB72E]/30">
                  24 Active
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-[#FBB72E]" />
                  <div>
                    <p className="text-sm font-semibold text-white">Automated Candidate Rankings</p>
                    <p className="text-xs text-slate-400">Instant AI score calculation on batch of 850+</p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-[#FBB72E]/20 text-[#FBB72E] border border-[#FBB72E]/30">
                  Instant Match
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-[#00102b] border border-[#0f2d5c] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#FBB72E]" />
                  <div>
                    <p className="text-sm font-semibold text-white">Verified Resume Records</p>
                    <p className="text-xs text-slate-400">Authenticated project github links & academic records</p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-[#FBB72E]/20 text-[#FBB72E] border border-[#FBB72E]/30">
                  Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#0f2d5c] bg-[#011940] py-10 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-[#FBB72E] p-1 flex items-center justify-center">
              <img src="/logo.svg" alt="Hirenza Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-sm font-bold text-white">Hirenza</span>
            <span className="text-slate-400">• From Skills to Opportunities</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={handleStudentClick}
              className="text-slate-300 hover:text-[#FBB72E] transition-colors cursor-pointer"
            >
              Student Portal
            </button>
            <button
              type="button"
              onClick={handlePlacementClick}
              className="text-slate-300 hover:text-[#FBB72E] transition-colors cursor-pointer"
            >
              Placement Cell
            </button>
            <Link to="/login" className="text-slate-300 hover:text-[#FBB72E] transition-colors">Sign In</Link>
            <Link to="/register" className="text-slate-300 hover:text-[#FBB72E] transition-colors">Register</Link>
          </div>
          <p>© 2026 Hirenza Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
