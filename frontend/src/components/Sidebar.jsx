import { NavLink } from "react-router-dom";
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
} from "lucide-react";
import { isPlacementRole } from "../services/api";

export function Sidebar({ role = "student" }) {
  const isPlacement = isPlacementRole(role);
  const studentNavItems = [
    { label: "Overview", to: "/student/dashboard", icon: LayoutDashboard },
    { label: "Resume Analyzer", to: "/student/resume-upload", icon: FileText, badge: "AI Parsed" },
    { label: "Skill Gap Matrix", to: "/student/skill-gap", icon: Compass, badge: "3 Actions" },
    { label: "Learning Roadmap", to: "/student/roadmap", icon: MapPin },
    { label: "Interview Simulator", to: "/student/interview-prep", icon: Bot, badge: "New" },
    { label: "Match Results", to: "/student/match-results", icon: Target },
  ];

  const placementNavItems = [
    { label: "Cell Overview", to: "/placement/dashboard", icon: LayoutDashboard },
    { label: "Job Drives", to: "/placement/jobs", icon: Briefcase, badge: "24 Active" },
    { label: "Candidate Rankings", to: "/placement/rankings", icon: Users },
    { label: "AI Match Report", to: "/placement/match-results", icon: Target },
  ];

  const items = isPlacement ? placementNavItems : studentNavItems;

  return (
    <aside className="w-64 xl:w-[268px] shrink-0 hidden md:flex flex-col border-r border-[#0f2d5c] bg-[#011940] text-white p-3.5 h-full overflow-y-auto">
      <div className="space-y-1">
        <p className="px-3 text-[11px] font-bold text-[#FBB72E] uppercase tracking-wider mb-2">
          {isPlacement ? "Placement Cell Command" : "Career Accelerators"}
        </p>

        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-[#FBB72E]/15 text-[#FBB72E] font-semibold border border-[#FBB72E]/30 shadow-sm"
                    : "text-slate-300 hover:text-white hover:bg-white/10 border border-transparent"
                }`
              }
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-5 h-5 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4 shrink-0 transition-transform group-hover:scale-110" />
                </div>
                <span className="truncate text-sm leading-none">{item.label}</span>
              </div>
              {item.badge && (
                <span className="inline-flex items-center justify-center shrink-0 whitespace-nowrap text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FBB72E]/20 text-[#FBB72E] border border-[#FBB72E]/30 leading-normal tracking-tight">
                  {item.badge}
                </span>
              )}
            </NavLink>
          );
        })}
      </div>

      {/* Dynamic Mini Card at Bottom */}
      <div className="mt-auto pt-6">
        {role === "student" ? (
          <div className="p-3.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c] relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#FBB72E] shrink-0" />
                <span>Readiness Score</span>
              </span>
              <span className="text-xs font-bold text-[#FBB72E] shrink-0">88%</span>
            </div>
            {/* Progress bar */}
            <div className="w-full bg-[#011940] rounded-full h-1.5 overflow-hidden mb-2">
              <div className="bg-[#FBB72E] h-1.5 rounded-full w-[88%]" />
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              Tier-1 Ready! Complete Docker module to reach 95%.
            </p>
          </div>
        ) : (
          <div className="p-3.5 rounded-2xl bg-[#00102b] border border-[#0f2d5c]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[#FBB72E] shrink-0" />
                <span>Placement Drive</span>
              </span>
              <span className="text-xs font-bold text-[#FBB72E] shrink-0">92.1%</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              805 of 874 eligible students placed across 168 recruiters.
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export default Sidebar;
