import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  Mail,
  GraduationCap,
  Briefcase,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import { api } from "../services/api";
import Button from "../components/Button";

export function Login() {
  const [role, setRole] = useState("student");
  const [email, setEmail] = useState("aarav.sharma@placera.edu");
  const [password, setPassword] = useState("password123");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleQuickFill = (targetRole) => {
    setRole(targetRole);
    if (targetRole === "student") {
      setEmail("aarav.sharma@placera.edu");
      setPassword("password123");
    } else {
      setEmail("priya.nair@placera.edu");
      setPassword("admin2026");
    }
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please provide both email and password.");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      await api.auth.login({ email, password, role });
      const targetPath = role === "placement" ? "/placement/dashboard" : "/student/dashboard";
      navigate(targetPath, { replace: true });
    } catch {
      setError("Invalid credentials. Please try again.");
    } finally {
      setIsLoading(false);
    }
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
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                role === "student"
                  ? "bg-[#011940] text-white shadow-sm"
                  : "text-[#64748B] hover:text-[#011940]"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student Portal
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill("placement")}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
                role === "placement"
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
                className="text-[#011940] hover:underline font-semibold"
              >
                Use Student Demo
              </button>
              <span className="text-slate-300">•</span>
              <button
                type="button"
                onClick={() => handleQuickFill("placement")}
                className="text-[#011940] hover:underline font-semibold"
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
                <a href="#forgot" className="text-xs text-[#011940] hover:underline font-medium">
                  Forgot?
                </a>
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
                Sign In as {role === "placement" ? "Placement Officer" : "Student"}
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
    </div>
  );
}

export default Login;
