import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import {
  Lock,
  Mail,
  GraduationCap,
  Briefcase,
  ArrowRight,
  AlertCircle,
  X,
  Info,
  KeyRound,
} from "lucide-react";
import { api, isPlacementRole, normalizeRole } from "../services/api";
import Button from "../components/Button";

export function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

  const initialRole = searchParams.get("role") || location.state?.role || "student";
  const isPlacement = isPlacementRole(initialRole);

  const [role, setRole] = useState(isPlacement ? "placement_officer" : "student");
  const [email, setEmail] = useState(isPlacement ? "priya.nair@placera.edu" : "aarav.sharma@placera.edu");
  const [password, setPassword] = useState(isPlacement ? "admin2026" : "password123");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Forgot Password Modal State
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState("");
  const [forgotSubmitted, setForgotSubmitted] = useState(false);

  const handleQuickFill = (targetRole) => {
    const isTargetPlacement = isPlacementRole(targetRole);
    const normalized = isTargetPlacement ? "placement_officer" : "student";
    setRole(normalized);
    if (!isTargetPlacement) {
      setEmail("aarav.sharma@placera.edu");
      setPassword("password123");
    } else {
      setEmail("priya.nair@placera.edu");
      setPassword("admin2026");
    }
    setError("");
  };

  // Keyboard accessibility: Escape to close modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isForgotOpen) {
        setIsForgotOpen(false);
        setForgotError("");
        setForgotSubmitted(false);
      }
    };
    if (isForgotOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isForgotOpen]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please provide both email and password.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await api.auth.login({ email, password, role: normalizeRole(role) });
      const targetPath = isPlacementRole(role) ? "/placement/dashboard" : "/student/dashboard";
      navigate(targetPath, { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenForgot = () => {
    setForgotEmail(email || "");
    setForgotError("");
    setForgotSubmitted(false);
    setIsForgotOpen(true);
  };

  const handleCloseForgot = () => {
    setIsForgotOpen(false);
    setForgotError("");
    setForgotSubmitted(false);
  };

  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setForgotError("");

    const trimmed = forgotEmail.trim();
    if (!trimmed) {
      setForgotError("Please enter your registered email address.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setForgotError("Please enter a valid email address (e.g. name@college.edu).");
      return;
    }

    setForgotLoading(true);
    setTimeout(() => {
      setForgotLoading(false);
      setForgotSubmitted(true);
    }, 600);
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-6 group">
          <div className="w-10 h-10 rounded-xl bg-[#FBB72E] p-1.5 shadow-md shadow-[#FBB72E]/25 group-hover:scale-105 transition-transform flex items-center justify-center">
            <img src="/logo.svg" alt="Placera" className="w-full h-full object-contain" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-[#011940]">
            Placera
          </span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">Welcome back</h2>
        <p className="mt-2 text-sm text-[#64748B]">
          Sign in to your campus placement portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-xl">
          
          {/* Role Selector Tabs */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F5F7FB] rounded-xl mb-6 border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => handleQuickFill("student")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                !isPlacementRole(role)
                  ? "bg-[#011940] text-white shadow-sm"
                  : "text-[#64748B] hover:text-[#011940]"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill("placement_officer")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                isPlacementRole(role)
                  ? "bg-[#011940] text-white shadow-sm"
                  : "text-[#64748B] hover:text-[#011940]"
              }`}
            >
              <Briefcase className="w-4 h-4" />
              Placement Officer
            </button>
          </div>

          {/* Quick Demo Credentials Pill */}
          <div className="mb-6 p-3 rounded-xl bg-[#F5F7FB] border border-[#E2E8F0] flex items-center justify-between text-xs">
            <span className="text-[#64748B]">Quick Test:</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => handleQuickFill("student")}
                className="text-[#011940] hover:underline font-semibold cursor-pointer"
              >
                Use Student Demo
              </button>
              <span className="text-slate-300">•</span>
              <button
                type="button"
                onClick={() => handleQuickFill("placement")}
                className="text-[#011940] hover:underline font-semibold cursor-pointer"
              >
                Use TPO Demo
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-600">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                Official Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@college.edu"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940] transition-all"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-[#181818]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={handleOpenForgot}
                  className="text-xs text-[#011940] hover:underline font-semibold cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940] transition-all"
                />
              </div>
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                fullWidth
                size="md"
                isLoading={isLoading}
                icon={ArrowRight}
                iconPosition="right"
              >
                Sign In as {isPlacementRole(role) ? "Placement Officer" : "Student"}
              </Button>
            </div>
          </form>

          <div className="mt-6 text-center text-xs text-[#64748B]">
            Don't have an account yet?{" "}
            <Link to="/register" className="font-semibold text-[#011940] hover:underline">
              Register here
            </Link>
          </div>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {isForgotOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="forgot-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#011940]/60 backdrop-blur-sm"
          onClick={handleCloseForgot}
        >
          <div
            className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 text-[#181818] relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header & Close Button */}
            <div className="flex items-start justify-between pb-2 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#011940] text-[#FBB72E] flex items-center justify-center shadow-xs shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="forgot-modal-title" className="text-lg font-bold text-[#011940]">
                    Reset Your Password
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Enter your registered email address to request a password reset.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseForgot}
                aria-label="Close modal"
                className="text-[#64748B] hover:text-[#181818] p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Error Banner */}
            {forgotError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-600">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{forgotError}</span>
              </div>
            )}

            {/* Form or Demo Notice State */}
            {!forgotSubmitted ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                    Registered Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                    <input
                      type="email"
                      required
                      autoFocus
                      value={forgotEmail}
                      onChange={(e) => {
                        setForgotEmail(e.target.value);
                        if (forgotError) setForgotError("");
                      }}
                      placeholder="name@college.edu"
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940] transition-all"
                    />
                  </div>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    size="md"
                    isLoading={forgotLoading}
                    icon={ArrowRight}
                    iconPosition="right"
                  >
                    Send Reset Link
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    fullWidth
                    size="sm"
                    onClick={handleCloseForgot}
                  >
                    Back to Login
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-5">
                {/* Honest Demo Mode Disclaimer */}
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 space-y-2">
                  <div className="flex items-center gap-2 font-bold text-xs">
                    <Info className="w-4 h-4 text-[#FBB72E] shrink-0" />
                    <span>Demo Mode Active</span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-800">
                    <strong>Demo mode:</strong> Password reset emails are not available yet because email services are not connected in this frontend prototype.
                  </p>
                  <p className="text-[11px] text-amber-700">
                    A reset request for <strong>{forgotEmail}</strong> was simulated locally. You can use the quick demo credentials on the sign-in screen to access the portal directly.
                  </p>
                </div>

                <div className="pt-2 flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="primary"
                    fullWidth
                    size="md"
                    onClick={handleCloseForgot}
                  >
                    Back to Login
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Login;
