import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Menu,
  X,
  Bell,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  CheckCheck,
  Sparkles,
} from "lucide-react";
import { api, isPlacementRole, normalizeRole } from "../services/api";
import Button from "./Button";

const studentInitialNotifications = [
  {
    id: "st_1",
    title: "Campus Drive Announced",
    message: "NexusCloud announced SDE-1 (₹24 LPA). Your profile scored 94% ATS match.",
    time: "10m ago",
    read: false,
  },
  {
    id: "st_2",
    title: "Skill Gap Matrix Alert",
    message: "2 recommended upskilling roadmap items ready: Docker Containers & FastAPIs.",
    time: "2h ago",
    read: false,
  },
  {
    id: "st_3",
    title: "Resume Analysis Completed",
    message: "Aarav_Sharma_Resume_2026.pdf verified with 96 ATS readiness score.",
    time: "1d ago",
    read: true,
  },
];

const placementInitialNotifications = [
  {
    id: "pl_1",
    title: "New Student Applications",
    message: "32 candidate resumes submitted for NexusCloud SDE-1 recruitment drive.",
    time: "15m ago",
    read: false,
  },
  {
    id: "pl_2",
    title: "Automated Rankings Updated",
    message: "AI candidate rankings generated for PulsePay Financial (48 candidates).",
    time: "1h ago",
    read: false,
  },
  {
    id: "pl_3",
    title: "Placement Cell Milestone",
    message: "Computer Science achieved 96.6% placement rate with 232 placed students.",
    time: "1d ago",
    read: true,
  },
];

export function Navbar({ currentRole }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);

  const [isAuthenticated, setIsAuthenticated] = useState(() => api.auth.isAuthenticated());
  const [activeRole, setActiveRole] = useState(() => normalizeRole(currentRole || api.auth.getRole() || "student"));
  const [user, setUser] = useState(() => api.auth.getCurrentUser());

  const [notifications, setNotifications] = useState(() => {
    const role = currentRole || api.auth.getRole() || "student";
    return isPlacementRole(role) ? placementInitialNotifications : studentInitialNotifications;
  });

  const notificationRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();

  // Sync auth & notifications when role switches or storage event fires
  useEffect(() => {
    const handleAuthChange = () => {
      const isAuth = api.auth.isAuthenticated();
      setIsAuthenticated(isAuth);
      const updatedRole = normalizeRole(currentRole || api.auth.getRole() || "student");
      setActiveRole(updatedRole);
      setUser(api.auth.getCurrentUser());
      setNotifications(isPlacementRole(updatedRole) ? placementInitialNotifications : studentInitialNotifications);
    };

    handleAuthChange();

    if (api.auth.isAuthenticated()) {
      api.auth.fetchMe().then((me) => {
        if (me) {
          setUser(me);
          setActiveRole(normalizeRole(me.role));
        }
      }).catch(() => {});
    }

    window.addEventListener("placera_auth_change", handleAuthChange);
    window.addEventListener("storage", handleAuthChange);

    return () => {
      window.removeEventListener("placera_auth_change", handleAuthChange);
      window.removeEventListener("storage", handleAuthChange);
    };
  }, [currentRole]);

  // Click outside & Escape key listeners
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setNotificationOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileDropdownOpen(false);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setNotificationOpen(false);
        setProfileDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleLogout = () => {
    api.auth.logout();
    setProfileDropdownOpen(false);
    navigate("/");
  };

  const dashboardRoute = isPlacementRole(activeRole) ? "/placement/dashboard" : "/student/dashboard";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#0f2d5c] bg-[#011940] text-white shadow-md">
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 relative">
          
          {/* Left Side: Brand Logo */}
          <div className="flex items-center shrink-0 lg:flex-1">
            <Link to={isAuthenticated ? dashboardRoute : "/"} className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-[#FBB72E] p-1.5 shadow-md shadow-[#FBB72E]/25 group-hover:scale-105 transition-transform flex items-center justify-center">
                <img src="/logo.svg" alt="Placera" className="w-full h-full object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-bold tracking-tight text-white flex items-center gap-1.5">
                  Placera
                </span>
              </div>
            </Link>
          </div>

          {/* Center Navigation Links: Conditionally rendered for Authenticated vs Public */}
          {isAuthenticated ? (
            <nav className="hidden lg:flex items-center justify-center gap-1 shrink-0">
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
          ) : (
            <nav className="hidden lg:flex items-center justify-center gap-1 shrink-0">
              <a
                href="#features"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                Features
              </a>
              <a
                href="#universities"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:text-white hover:bg-white/10 transition-colors"
              >
                Universities & TPO
              </a>
              <Link
                to="/login?role=student"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:text-[#FBB72E] hover:bg-white/10 transition-colors"
              >
                Student Workspace
              </Link>
              <Link
                to="/login?role=placement"
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium text-slate-200 hover:text-[#FBB72E] hover:bg-white/10 transition-colors"
              >
                Placement Cell
              </Link>
            </nav>
          )}

          {/* Right Profile & Actions: Authenticated vs Logged Out */}
          <div className="flex items-center gap-3 shrink-0 lg:flex-1 lg:justify-end">
            {isAuthenticated && user ? (
              <>
                {/* Functional Notifications Dropdown */}
                <div className="relative" ref={notificationRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationOpen(!notificationOpen);
                      setProfileDropdownOpen(false);
                    }}
                    className="relative p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="Notifications"
                    aria-label="Toggle notifications"
                    aria-expanded={notificationOpen}
                  >
                    <Bell className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FBB72E] text-[#011940] text-[10px] font-extrabold flex items-center justify-center ring-2 ring-[#011940] animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {notificationOpen && (
                    <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl bg-[#011940] border border-[#0f2d5c] shadow-2xl py-3 z-50">
                      <div className="px-4 pb-2.5 border-b border-[#0f2d5c] flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-[#FBB72E]" />
                          <span className="text-xs font-bold text-white">Notifications</span>
                          {unreadCount > 0 && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-[#FBB72E]/20 text-[#FBB72E] border border-[#FBB72E]/30">
                              {unreadCount} new
                            </span>
                          )}
                        </div>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllAsRead}
                            className="text-[11px] text-[#FBB72E] hover:underline cursor-pointer font-medium"
                          >
                            Mark all as read
                          </button>
                        )}
                      </div>

                      <div className="max-h-72 overflow-y-auto divide-y divide-[#0f2d5c]/60 py-1">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-slate-400 space-y-1">
                            <CheckCheck className="w-7 h-7 mx-auto text-slate-500 mb-1" />
                            <p className="text-xs font-medium text-slate-300">All caught up!</p>
                            <p className="text-[11px] text-slate-400">No new notifications for your account.</p>
                          </div>
                        ) : (
                          notifications.map((item) => (
                            <div
                              key={item.id}
                              onClick={() => markAsRead(item.id)}
                              className={`px-4 py-2.5 hover:bg-white/5 transition-colors cursor-pointer flex items-start gap-3 ${
                                !item.read ? "bg-white/[0.04]" : ""
                              }`}
                            >
                              <span
                                className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                  !item.read ? "bg-[#FBB72E]" : "bg-transparent"
                                }`}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between gap-2">
                                  <p className={`text-xs truncate ${!item.read ? "font-bold text-white" : "font-medium text-slate-300"}`}>
                                    {item.title}
                                  </p>
                                  <span className="text-[10px] text-slate-400 shrink-0">{item.time}</span>
                                </div>
                                <p className="text-[11px] text-slate-300 mt-0.5 leading-snug line-clamp-2">
                                  {item.message}
                                </p>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Dropdown */}
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileDropdownOpen(!profileDropdownOpen);
                      setNotificationOpen(false);
                    }}
                    className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-white/10 transition-colors border border-transparent hover:border-[#0f2d5c] cursor-pointer"
                  >
                    <img
                      src={user.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100"}
                      alt={user.name}
                      className="w-8 h-8 rounded-lg object-cover ring-1 ring-[#FBB72E]/50"
                    />
                    <div className="hidden sm:flex flex-col text-left">
                      <span className="text-xs font-semibold text-white leading-tight">{user.name}</span>
                      <span className="text-[10px] text-[#FBB72E] capitalize font-medium">{isPlacementRole(activeRole) ? "Placement Officer" : "Student"}</span>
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
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-4 py-2 text-xs text-rose-400 hover:bg-rose-500/10 text-left cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 sm:gap-3">
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="text-white hover:bg-white/10 font-medium">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="primary" size="sm" className="font-semibold shadow-sm">
                    Get Started
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-200 hover:text-white hover:bg-white/10 cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-b border-[#0f2d5c] bg-[#011940] px-4 pt-2 pb-6 space-y-3">
          {isAuthenticated ? (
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
              <div className="pt-3 border-t border-[#0f2d5c]">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  Sign Out ({user?.name})
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <a
                  href="#features"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-white"
                >
                  Features
                </a>
                <a
                  href="#universities"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-white"
                >
                  Universities & TPO
                </a>
                <Link
                  to="/login?role=student"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Student Workspace
                </Link>
                <Link
                  to="/login?role=placement"
                  onClick={() => setMobileMenuOpen(false)}
                  className="block px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10 hover:text-[#FBB72E]"
                >
                  Placement Cell
                </Link>
              </div>
              <div className="pt-3 border-t border-[#0f2d5c] flex flex-col gap-2">
                <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" fullWidth size="sm" className="text-white border-white/20">
                    Sign In
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="primary" fullWidth size="sm">
                    Get Started
                  </Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export default Navbar;
