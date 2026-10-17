import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Sparkles,
  Menu,
  X,
  Bell,
  LogOut,
  ChevronDown,
  LayoutDashboard,
} from "lucide-react";
import { api } from "../services/api";

export function Navbar({ currentRole }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const user = api.auth.getCurrentUser();
  const activeRole = currentRole || user?.role || api.auth.getRole() || "student";

  const handleLogout = () => {
    api.auth.logout();
    navigate("/login");
  };

  const dashboardRoute = activeRole === "placement" ? "/placement/dashboard" : "/student/dashboard";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#0f2d5c] bg-[#011940] text-white shadow-md">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Left Side: Brand & Nav Links */}
          <div className="flex items-center gap-6 xl:gap-8 min-w-0">
            <Link to={dashboardRoute} className="flex items-center gap-3 group shrink-0">
              <div className="w-10 h-10 rounded-xl bg-[#FBB72E] p-1.5 shadow-md shadow-[#FBB72E]/25 group-hover:scale-105 transition-transform flex items-center justify-center">
                <img src="/logo.svg" alt="Placera" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                  Placera
                </span>
              </div>
            </Link>

            {/* Navigation Links shifted to left */}
            <nav className="hidden lg:flex items-center gap-1">
              {activeRole === "student" ? (
                <>
                  <NavLink
                    to="/student/dashboard"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Dashboard
                  </NavLink>
                  <NavLink
                    to="/student/resume-upload"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Resume Analyzer
                  </NavLink>
                  <NavLink
                    to="/student/skill-gap"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Skill Gap
                  </NavLink>
                  <NavLink
                    to="/student/roadmap"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Roadmap
                  </NavLink>
                  <NavLink
                    to="/student/interview-prep"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Interview Prep
                  </NavLink>
                  <NavLink
                    to="/student/match-results"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Match Results
                  </NavLink>
                </>
              ) : (
                <>
                  <NavLink
                    to="/placement/dashboard"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Dashboard
                  </NavLink>
                  <NavLink
                    to="/placement/jobs"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Job Management
                  </NavLink>
                  <NavLink
                    to="/placement/rankings"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    Candidate Rankings
                  </NavLink>
                  <NavLink
                    to="/placement/match-results"
                    className={({ isActive }) =>
                      `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-[#FBB72E]/20 text-[#FBB72E] font-semibold border border-[#FBB72E]/30"
                          : "text-slate-200 hover:text-white hover:bg-white/10"
                      }`
                    }
                  >
                    AI Match Report
                  </NavLink>
                </>
              )}
            </nav>
          </div>

          {/* Right Profile & Actions */}
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            {/* Notifications */}
            <button
              type="button"
              className="relative p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FBB72E] ring-4 ring-[#011940] animate-pulse" />
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-white/10 transition-colors border border-transparent hover:border-[#0f2d5c]"
              >
                <img
                  src={user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"}
                  alt={user.name}
                  className="w-8 h-8 rounded-lg object-cover ring-1 ring-[#FBB72E]/50"
                />
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-white leading-tight">{user.name}</span>
                  <span className="text-[10px] text-[#FBB72E] capitalize font-medium">{activeRole === "placement" ? "Placement Officer" : "Student"}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-[#011940] border border-[#0f2d5c] shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-[#0f2d5c]">
                    <p className="text-xs font-semibold text-white">{user.name}</p>
                    <p className="text-[11px] text-slate-300 truncate">{user.email}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      to={dashboardRoute}
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-[#FBB72E]" />
                      Dashboard
                    </Link>
                    <Link
                      to="/"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#FBB72E]" />
                      Platform Homepage
                    </Link>
                  </div>
                  <div className="border-t border-[#0f2d5c] pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileDropdownOpen(false);
                        handleLogout();
                      }}
                      className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-400 hover:bg-rose-500/10 text-left"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/10"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#0f2d5c] bg-[#011940] px-4 pt-2 pb-6 space-y-3">
          <div className="space-y-1">
            {activeRole === "student" ? (
              <>
                <Link
                  to="/student/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Dashboard
                </Link>
                <Link
                  to="/student/resume-upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Resume Analyzer
                </Link>
                <Link
                  to="/student/skill-gap"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Skill Gap
                </Link>
                <Link
                  to="/student/roadmap"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Learning Roadmap
                </Link>
                <Link
                  to="/student/interview-prep"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Interview Prep
                </Link>
                <Link
                  to="/student/match-results"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Match Results
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/placement/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Placement Dashboard
                </Link>
                <Link
                  to="/placement/jobs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Job Management
                </Link>
                <Link
                  to="/placement/rankings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Candidate Rankings
                </Link>
                <Link
                  to="/placement/match-results"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Match Results
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

export default Navbar;
