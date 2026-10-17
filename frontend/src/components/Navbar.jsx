import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Menu,
  X,
  Bell,
  LogOut,
  GraduationCap,
  Briefcase,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import { api } from '../services/api';

export function Navbar({ currentRole = 'student', onRoleSwitch }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const navigate = useNavigate();

  const user = api.auth.getCurrentUser();

  const handleRoleToggle = (newRole) => {
    localStorage.setItem('placera_user_role', newRole);
    localStorage.setItem('sb_user_role', newRole);
    if (onRoleSwitch) {
      onRoleSwitch(newRole);
    }
    if (newRole === 'placement') {
      navigate('/placement/dashboard');
    } else {
      navigate('/student/dashboard');
    }
  };

  const handleLogout = () => {
    api.auth.logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo & Brand */}
          <div className="flex items-center gap-8">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-cyan-400 p-0.5 shadow-lg shadow-indigo-500/20 group-hover:scale-105 transition-transform">
                <img src="/logo.svg" alt="Placera" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                  Plac<span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">era</span>
                </span>
                <span className="text-[10px] font-medium text-slate-400 tracking-wider uppercase">AI Placement Matrix</span>
              </div>
            </Link>

            {/* Role Switcher Pill (Quick preview switch) */}
            <div className="hidden md:flex items-center p-1 bg-slate-900 border border-slate-800 rounded-full text-xs">
              <button
                type="button"
                onClick={() => handleRoleToggle('student')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition-all ${
                  currentRole === 'student'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                Student
              </button>
              <button
                type="button"
                onClick={() => handleRoleToggle('placement')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full font-medium transition-all ${
                  currentRole === 'placement'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Briefcase className="w-3.5 h-3.5" />
                Placement Officer
              </button>
            </div>
          </div>

          {/* Center Navigation Links */}
          <nav className="hidden lg:flex items-center gap-1">
            {currentRole === 'student' ? (
              <>
                <NavLink
                  to="/student/dashboard"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Dashboard
                </NavLink>
                <NavLink
                  to="/student/resume-upload"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Resume Analyzer
                </NavLink>
                <NavLink
                  to="/student/skill-gap"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Skill Gap
                </NavLink>
                <NavLink
                  to="/student/roadmap"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Roadmap
                </NavLink>
                <NavLink
                  to="/student/interview-prep"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-indigo-500/10 text-indigo-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Interview AI
                </NavLink>
              </>
            ) : (
              <>
                <NavLink
                  to="/placement/dashboard"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-purple-500/10 text-purple-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Cell Overview
                </NavLink>
                <NavLink
                  to="/placement/jobs"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-purple-500/10 text-purple-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Job Drives
                </NavLink>
                <NavLink
                  to="/placement/rankings"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-purple-500/10 text-purple-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  Candidate Rankings
                </NavLink>
                <NavLink
                  to="/placement/match-results"
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive ? 'bg-purple-500/10 text-purple-400' : 'text-slate-300 hover:text-white hover:bg-slate-800/50'
                    }`
                  }
                >
                  AI Match Report
                </NavLink>
              </>
            )}
          </nav>

          {/* Right Profile & Actions */}
          <div className="flex items-center gap-3">
            {/* Notifications */}
            <button
              type="button"
              className="relative p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-cyan-400 ring-4 ring-slate-950 animate-pulse" />
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-slate-800/60 transition-colors border border-transparent hover:border-slate-800"
              >
                <img
                  src={user.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100'}
                  alt={user.name}
                  className="w-8 h-8 rounded-lg object-cover ring-1 ring-slate-700"
                />
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-slate-200 leading-tight">{user.name}</span>
                  <span className="text-[10px] text-slate-400 capitalize">{currentRole}</span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-800">
                    <p className="text-xs font-semibold text-white">{user.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                  </div>
                  <div className="py-1">
                    <Link
                      to="/"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                      Platform Homepage
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        handleRoleToggle(currentRole === 'student' ? 'placement' : 'student');
                        setProfileDropdownOpen(false);
                      }}
                      className="w-full flex items-center justify-between px-4 py-2 text-xs text-slate-300 hover:bg-slate-800 hover:text-white text-left"
                    >
                      <span>Switch to {currentRole === 'student' ? 'Placement Cell' : 'Student'}</span>
                      <ExternalLink className="w-3 h-3 text-slate-500" />
                    </button>
                  </div>
                  <div className="border-t border-slate-800 pt-1">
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
              className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-slate-800 bg-slate-950 px-4 pt-2 pb-6 space-y-3">
          <div className="flex gap-2 p-1 bg-slate-900 rounded-lg">
            <button
              type="button"
              onClick={() => {
                handleRoleToggle('student');
                setMobileMenuOpen(false);
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md text-center ${
                currentRole === 'student' ? 'bg-indigo-600 text-white' : 'text-slate-400'
              }`}
            >
              Student Mode
            </button>
            <button
              type="button"
              onClick={() => {
                handleRoleToggle('placement');
                setMobileMenuOpen(false);
              }}
              className={`flex-1 py-1.5 text-xs font-medium rounded-md text-center ${
                currentRole === 'placement' ? 'bg-purple-600 text-white' : 'text-slate-400'
              }`}
            >
              Placement Cell
            </button>
          </div>

          <div className="space-y-1">
            {currentRole === 'student' ? (
              <>
                <Link
                  to="/student/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Dashboard
                </Link>
                <Link
                  to="/student/resume-upload"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Resume Analyzer
                </Link>
                <Link
                  to="/student/skill-gap"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Skill Gap
                </Link>
                <Link
                  to="/student/roadmap"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Learning Roadmap
                </Link>
                <Link
                  to="/student/interview-prep"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Interview Prep
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/placement/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Placement Dashboard
                </Link>
                <Link
                  to="/placement/jobs"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Job Management
                </Link>
                <Link
                  to="/placement/rankings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
                >
                  Candidate Rankings
                </Link>
                <Link
                  to="/placement/match-results"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-slate-800"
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
