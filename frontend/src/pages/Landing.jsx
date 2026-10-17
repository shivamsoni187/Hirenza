import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import Button from '../components/Button';

export function Landing() {
  const stats = [
    { label: 'Placement Rate', value: '92.4%', change: '+14% YoY' },
    { label: 'Hiring Partners', value: '168+', change: 'Fortune 500 & Startups' },
    { label: 'Average Package', value: '₹14.8 LPA', change: 'Top tier offers' },
    { label: 'Resume Match Accuracy', value: '98.2%', change: 'Semantic AI engine' },
  ];

  const features = [
    {
      icon: FileSearch,
      title: 'Deep Resume Intelligence',
      description: 'Upload your resume in PDF/DOCX. Our parser extracts latent technical competencies, verified projects, and scores your ATS compatibility in seconds.',
      gradient: 'from-blue-500/20 to-indigo-500/20',
      border: 'border-blue-500/30',
      iconColor: 'text-blue-400',
    },
    {
      icon: TrendingUp,
      title: 'Automated Skill Gap Analysis',
      description: 'Pinpoint the exact technologies standing between you and your dream job. Compare your stack directly against live job descriptions.',
      gradient: 'from-purple-500/20 to-pink-500/20',
      border: 'border-purple-500/30',
      iconColor: 'text-purple-400',
    },
    {
      icon: MapPin,
      title: 'Actionable Learning Roadmaps',
      description: 'Convert identified skill gaps into personalized, week-by-week learning pathways with curated tutorials, project milestones, and self-checks.',
      gradient: 'from-cyan-500/20 to-emerald-500/20',
      border: 'border-cyan-500/30',
      iconColor: 'text-cyan-400',
    },
    {
      icon: Bot,
      title: 'AI Mock Interview Simulator',
      description: 'Practice real-world technical and behavioral questions curated by industry hiring managers, complete with instant AI feedback and scoring.',
      gradient: 'from-amber-500/20 to-orange-500/20',
      border: 'border-amber-500/30',
      iconColor: 'text-amber-400',
    },
  ];

  return (
    <div className="relative overflow-hidden bg-slate-950 text-slate-100 min-h-screen">
      {/* Background Ambient Glows */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-[600px] overflow-hidden pointer-events-none -z-10">
        <div className="absolute -top-32 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-[128px]" />
        <div className="absolute top-10 right-1/4 w-96 h-96 bg-purple-600/20 rounded-full blur-[128px]" />
        <div className="absolute top-64 left-1/2 -translate-x-1/2 w-[600px] h-64 bg-cyan-600/15 rounded-full blur-[140px]" />
      </div>

      {/* Hero Section */}
      <section className="pt-20 pb-16 lg:pt-28 lg:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        {/* Top Announcement Tag */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-xs text-slate-300 mb-8 shadow-inner hover:border-slate-700 transition-colors">
          <span className="flex h-2 w-2 rounded-full bg-indigo-400 animate-pulse" />
          <span className="font-semibold text-white">Placera 2.0</span>
          <span className="text-slate-500">•</span>
          <span>Next-Gen Campus Placement Engine</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </div>

        {/* Main Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-[1.1] mb-6">
          Bridge the Gap Between{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-300 to-cyan-400">
            Student Potential
          </span>{' '}
          and Dream Placements
        </h1>

        {/* Subhead */}
        <p className="text-lg sm:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
          An intelligent campus placement matrix empowering students with AI resume parsing & skill gap diagnostics, while providing placement cells with automated candidate rankings.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 max-w-md mx-auto mb-16">
          <Link to="/student/dashboard" className="w-full sm:w-auto">
            <Button size="lg" icon={GraduationCap} fullWidth className="sm:w-auto">
              Student Workspace
            </Button>
          </Link>
          <Link to="/placement/dashboard" className="w-full sm:w-auto">
            <Button size="lg" variant="secondary" icon={Briefcase} fullWidth className="sm:w-auto">
              Placement Cell Portal
            </Button>
          </Link>
        </div>

        {/* Hero Interactive Mock Preview Card */}
        <div className="max-w-4xl mx-auto rounded-3xl p-1 bg-gradient-to-b from-slate-700/50 via-slate-800/20 to-transparent shadow-2xl">
          <div className="rounded-[22px] bg-slate-900/90 border border-slate-800/80 p-6 sm:p-8 backdrop-blur-xl text-left">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-6 border-b border-slate-800 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white">Live AI Match Simulator</h3>
                  <p className="text-xs text-slate-400">Real-time vector alignment between candidate resume and open campus drive</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> 94% Match Score
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
              {/* Target Job */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Campus Opening</span>
                <p className="text-sm font-bold text-white mt-1">SDE-1 (Full Stack Cloud)</p>
                <p className="text-xs text-indigo-400">NexusCloud • ₹18-24 LPA</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">FastAPI</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">React</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">PostgreSQL</span>
                </div>
              </div>

              {/* Student Skills */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Extracted Student Skills</span>
                <p className="text-sm font-bold text-white mt-1">Aarav Sharma (CGPA 8.9)</p>
                <p className="text-xs text-emerald-400">Tier-1 Placement Ready</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">React 19</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Python</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">Docker</span>
                </div>
              </div>

              {/* Recommended Gap Fix */}
              <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Identified Skill Gap</span>
                <p className="text-sm font-bold text-white mt-1">Docker Compose & Redis</p>
                <p className="text-xs text-amber-400">+6% Boost Upon Completion</p>
                <div className="mt-3">
                  <Link
                    to="/student/roadmap"
                    className="inline-flex items-center gap-1.5 text-xs text-indigo-400 font-semibold hover:text-indigo-300"
                  >
                    View Customized Roadmap <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Counter Section */}
      <section className="border-y border-slate-800/80 bg-slate-900/40 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((s, idx) => (
            <div key={idx} className="text-center sm:text-left">
              <p className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">{s.value}</p>
              <p className="text-sm font-semibold text-slate-300 mt-1">{s.label}</p>
              <p className="text-xs text-indigo-400 mt-0.5">{s.change}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Core Features Grid */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-400">Comprehensive Suite</span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-white mt-2">
            Engineered for Campus Placements at Scale
          </h2>
          <p className="text-base text-slate-400 mt-3">
            Every tool students need to prepare and every utility placement officers need to drive 100% placement outcomes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((feat, i) => {
            const Icon = feat.icon;
            return (
              <div
                key={i}
                className={`p-8 rounded-3xl bg-gradient-to-br ${feat.gradient} bg-slate-900 border ${feat.border} hover:scale-[1.01] transition-all`}
              >
                <div className={`w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center ${feat.iconColor} mb-5`}>
                  <Icon className="w-6 h-6" />
                </div>
                <h3 className="text-xl font-bold text-white mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Dual Persona Showcase */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="rounded-3xl bg-slate-900 border border-slate-800 p-8 sm:p-12 overflow-hidden relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-purple-400">For Universities & TPO Cells</span>
              <h2 className="text-3xl font-extrabold text-white mt-2 mb-4">
                Automate Shortlisting & Placement Analytics
              </h2>
              <p className="text-sm text-slate-300 mb-6 leading-relaxed">
                Save 120+ hours per hiring season. Placera automates candidate ranking, tracks eligibility rules, generates batch statistics, and provides verified shortlists directly to corporate recruiters.
              </p>
              <div className="space-y-3 mb-8">
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Rank candidates by real semantic skill match, not just GPA keywords</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Real-time department-wise placement and CTC salary distribution</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Integrated job drive management and status progression</span>
                </div>
              </div>
              <Link to="/placement/dashboard">
                <Button variant="primary" icon={ArrowRight} iconPosition="right">
                  Access Placement Dashboard
                </Button>
              </Link>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Building2 className="w-5 h-5 text-indigo-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">Active Recruitment Drives</p>
                    <p className="text-xs text-slate-400">Google, Microsoft, NexusCloud, PulsePay</p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-indigo-500/20 text-indigo-300">
                  24 Active
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Users className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">Automated Candidate Rankings</p>
                    <p className="text-xs text-slate-400">Instant AI score calculation on batch of 850+</p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-purple-500/20 text-purple-300">
                  Instant Match
                </span>
              </div>
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  <div>
                    <p className="text-sm font-semibold text-white">Verified Resume Records</p>
                    <p className="text-xs text-slate-400">Authenticated project github links & academic records</p>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300">
                  Verified
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-10 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <img src="/logo.svg" alt="Placera Logo" className="w-6 h-6" />
            <span className="text-sm font-bold text-slate-300">Placera</span>
            <span>• Next-Gen Placement Matrix</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/student/dashboard" className="hover:text-slate-300 transition-colors">Student Portal</Link>
            <Link to="/placement/dashboard" className="hover:text-slate-300 transition-colors">Placement Cell</Link>
            <Link to="/login" className="hover:text-slate-300 transition-colors">Sign In</Link>
            <Link to="/register" className="hover:text-slate-300 transition-colors">Register</Link>
          </div>
          <p>© 2026 Placera Inc. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

export default Landing;
