import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Lock,
  Mail,
  User,
  GraduationCap,
  Briefcase,
  ArrowRight,
  AlertCircle,
  Hash,
} from "lucide-react";
import { api, isPlacementRole, normalizeRole } from "../services/api";
import Button from "../components/Button";
import GoogleAuthButton from "../components/GoogleAuthButton";

export function Register() {
  const [role, setRole] = useState("student");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    admission_number: "",
    department: "Computer Science & Engineering",
    graduationYear: "2026",
    password: "",
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "admission_number") {
      setFormData((prev) => ({ ...prev, [name]: value.toUpperCase() }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.password) {
      setError("Please fill in all required fields.");
      return;
    }

    if (!isPlacementRole(role)) {
      const admClean = (formData.admission_number || "").trim().toUpperCase();
      if (!admClean) {
        setError("College admission number is mandatory (e.g. 2024BTCS073).");
        return;
      }
      const admRegex = /^[0-9]{4}[A-Z]{4}[0-9]{3}$/;
      if (!admRegex.test(admClean)) {
        setError(
          "Invalid admission number format. Expected 4 digits year, 4 uppercase letters program, and 3 digits roll number (e.g. 2024BTCS073)."
        );
        return;
      }
    }

    setIsLoading(true);
    setError("");

    try {
      const { user } = await api.auth.register({
        ...formData,
        role: normalizeRole(role),
        admission_number: formData.admission_number.trim().toUpperCase(),
      });
      const destination = isPlacementRole(user.role)
        ? "/placement/dashboard"
        : "/student/dashboard";
      navigate(destination);
    } catch (err) {
      setError(err?.message || "Registration failed. Please check your details and try again.");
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
          <span className="text-2xl font-bold tracking-tight text-[#011940]">Placera</span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">Create an account</h2>
        <p className="mt-2 text-sm text-[#64748B]">Join the AI placement preparation platform</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-xl">
          {/* Role selector */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-[#F5F7FB] rounded-xl mb-6 border border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => {
                setRole("student");
                setError("");
              }}
              className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                !isPlacementRole(role)
                  ? "bg-[#011940] text-white shadow-sm"
                  : "text-[#64748B] hover:text-[#011940]"
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              Student
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("placement_officer");
                setError("");
              }}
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

          {/* Student Mode: Google Sign-Up and Form */}
          {!isPlacementRole(role) ? (
            <>
              {/* Google Sign-Up Integration for Students */}
              <div className="mb-6">
                <GoogleAuthButton
                  label="Sign up with Google"
                  admissionNumber={formData.admission_number}
                />
                <div className="relative my-5">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#E2E8F0]" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-[#64748B]">or register with email</span>
                  </div>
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
                    Full Name <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="e.g. Aarav Sharma"
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                    Email Address <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="student@university.edu"
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                    College Admission Number <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Hash className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      name="admission_number"
                      required
                      maxLength={11}
                      value={formData.admission_number}
                      onChange={handleChange}
                      placeholder="e.g. 2024BTCS073"
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm uppercase text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940]"
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-[#64748B]">
                    Format: 4 digits year, 4 letters program/dept, 3 digits roll (e.g. 2024BTCS073)
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                      Department
                    </label>
                    <select
                      name="department"
                      value={formData.department}
                      onChange={handleChange}
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                    >
                      <option value="Computer Science & Engineering">CSE</option>
                      <option value="Information Technology">IT</option>
                      <option value="Electronics & Communication">ECE</option>
                      <option value="Electrical Engineering">EEE</option>
                      <option value="Mechanical Engineering">Mech</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                      Passing Year
                    </label>
                    <select
                      name="graduationYear"
                      value={formData.graduationYear}
                      onChange={handleChange}
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl px-3 py-2.5 text-xs text-[#181818] focus:outline-none focus:ring-2 focus:ring-[#011940]"
                    >
                      <option value="2025">2025 Batch</option>
                      <option value="2026">2026 Batch</option>
                      <option value="2027">2027 Batch</option>
                      <option value="2028">2028 Batch</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                    Password <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                    <input
                      type="password"
                      name="password"
                      required
                      value={formData.password}
                      onChange={handleChange}
                      placeholder="Create a strong password"
                      className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940]"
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
                    Complete Student Registration
                  </Button>
                </div>
              </form>
            </>
          ) : (
            /* Placement Officer Mode: Public self-registration disabled. Institutional guidance displayed. */
            <div className="space-y-5 text-center py-4">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Briefcase className="w-7 h-7" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-[#011940]">
                  Institutional Account Provisioning
                </h3>
                <p className="mt-2 text-xs text-[#475569] leading-relaxed">
                  Placement Officer accounts are administratively provisioned by your campus or institution authority. Public self-registration and public Google sign-up are not permitted for this role.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-[#E2E8F0] text-xs text-[#64748B] text-left space-y-2">
                <div className="font-semibold text-[#181818]">Already an authorized officer?</div>
                <p>
                  If your institutional profile has already been provisioned, you can access your dashboard using your authorized credentials or linked Google identity on the login page.
                </p>
              </div>

              <Link
                to="/login"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#011940] text-white text-xs font-semibold hover:bg-[#072658] transition-colors"
              >
                Go to Placement Officer Sign-In
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}

          <div className="mt-6 text-center text-xs text-[#64748B]">
            Already have an account?{" "}
            <Link to="/login" className="font-semibold text-[#011940] hover:underline">
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Register;
