import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileText,
  Compass,
  MapPin,
  Bot,
  Briefcase,
  Users,
  Target,
  Sparkles,
  Award,
} from 'lucide-react';

export function Sidebar({ role = 'student' }) {
  const studentNavItems = [
    { label: 'Overview', to: '/student/dashboard', icon: LayoutDashboard },
    { label: 'Resume Analyzer', to: '/student/resume-upload', icon: FileText, badge: 'AI Parsed' },
    { label: 'Skill Gap Matrix', to: '/student/skill-gap', icon: Compass, badge: '3 Actions' },
    { label: 'Learning Roadmap', to: '/student/roadmap', icon: MapPin },
    { label: 'Interview Simulator', to: '/student/interview-prep', icon: Bot, badge: 'New' },
    { label: 'Match Results', to: '/student/match-results', icon: Target },
  ];

  const placementNavItems = [
    { label: 'Cell Overview', to: '/placement/dashboard', icon: LayoutDashboard },
    { label: 'Job Drives', to: '/placement/jobs', icon: Briefcase, badge: '24 Active' },
    { label: 'Candidate Rankings', to: '/placement/rankings', icon: Users },
    { label: 'AI Match Report', to: '/placement/match-results', icon: Target },
  ];

  const items = role === 'placement' ? placementNavItems : studentNavItems;

  return (
    <aside className="w-64 shrink-0 hidden md:flex flex-col border-r border-slate-800/80 bg-slate-950/50 backdrop-blur-md p-4 min-h-[calc(100vh-4rem)]">
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
          {role === 'placement' ? 'Placement Cell Command' : 'Career Accelerators'}
        </p>

        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? role === 'placement'
                      ? 'bg-purple-600/15 text-purple-300 border border-purple-500/30 shadow-sm'
                      : 'bg-indigo-600/15 text-indigo-300 border border-indigo-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
                }`
              }
            >
              <div className="flex items-center gap-3">
                <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    role === 'placement'
                      ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                      : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Dynamic Mini Card at Bottom */}
      <div className="mt-auto pt-6">
        {role === 'student' ? (
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-indigo-950/60 to-slate-900 border border-indigo-900/40 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-amber-400" />
                Readiness Score
              </span>
              <span className="text-xs font-bold text-indigo-400">88%</span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden mb-2">
              <div className="bg-gradient-to-r from-indigo-500 to-cyan-400 h-1.5 rounded-full w-[88%]" />
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              Tier-1 Ready! Complete Docker module to reach 95%.
            </p>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-gradient-to-br from-purple-950/60 to-slate-900 border border-purple-900/40">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-purple-400" />
                Placement Drive
              </span>
              <span className="text-xs font-bold text-purple-400">92.1%</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-snug">
              805 of 874 eligible students placed across 168 recruiters.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
