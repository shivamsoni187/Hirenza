import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Lock, ArrowRight, AlertCircle, CheckCircle2, KeyRound } from "lucide-react";
import { api } from "../services/api";
import Button from "../components/Button";

export function ResetPassword() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [isVerifying, setIsVerifying] = useState(() => Boolean(token));
  const [tokenValid, setTokenValid] = useState(false);
  const [tokenError, setTokenError] = useState(() =>
    !token ? "No password reset token was provided in the link." : ""
  );

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  useEffect(() => {
    if (!token) return;

    let isSubscribed = true;

    async function verify() {
      try {
        await api.auth.verifyResetToken(token);
        if (isSubscribed) {
          setTokenValid(true);
          setIsVerifying(false);
        }
      } catch (err) {
        if (isSubscribed) {
          setTokenValid(false);
          setTokenError(
            err?.message || "This password reset link is invalid, expired, or has already been used."
          );
          setIsVerifying(false);
        }
      }
    }

    verify();

    return () => {
      isSubscribed = false;
    };
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    if (!password || password.length < 6) {
      setSubmitError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setSubmitError("Passwords do not match. Please verify both fields.");
      return;
    }

    setIsSubmitting(true);

    try {
      await api.auth.resetPassword({
        token,
        new_password: password,
      });
      setIsSuccess(true);
    } catch (err) {
      setSubmitError(
        err?.message || "Failed to reset password. Please request a new recovery link."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link to="/" className="inline-flex items-center gap-2.5 mb-6 group">
          <div className="w-10 h-10 rounded-xl bg-[#FBB72E] p-1.5 shadow-md shadow-[#FBB72E]/25 group-hover:scale-105 transition-transform flex items-center justify-center">
            <img src="/logo.svg" alt="Hirenza" className="w-full h-full object-contain" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-[#011940]">Hirenza</span>
        </Link>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#011940]">
          {isSuccess ? "Password Updated" : "Reset Account Password"}
        </h2>
        <p className="mt-2 text-sm text-[#64748B]">
          {isSuccess
            ? "Your account credentials have been securely refreshed"
            : "Choose a strong, secure new password for your account"}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-xl">
          {/* Verifying Token State */}
          {isVerifying && (
            <div className="py-8 text-center space-y-3">
              <div className="w-8 h-8 border-3 border-slate-200 border-t-[#011940] rounded-full animate-spin mx-auto" />
              <p className="text-xs text-[#64748B]">Verifying recovery link authenticity...</p>
            </div>
          )}

          {/* Invalid or Expired Token State */}
          {!isVerifying && !tokenValid && (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-800 space-y-1">
                  <div className="font-bold">Recovery Link Expired or Invalid</div>
                  <p>{tokenError}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Link to="/login" className="w-full block">
                  <Button variant="primary" fullWidth size="md">
                    Request New Reset Link
                  </Button>
                </Link>
                <Link to="/login" className="w-full block">
                  <Button variant="ghost" fullWidth size="sm">
                    Back to Login
                  </Button>
                </Link>
              </div>
            </div>
          )}

          {/* Success State */}
          {!isVerifying && tokenValid && isSuccess && (
            <div className="space-y-6 text-center">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#011940]">Password Reset Complete</h3>
                <p className="text-xs text-[#64748B]">
                  Your password has been updated. You can now sign in using your new password.
                </p>
              </div>
              <Link to="/login" className="w-full block">
                <Button variant="primary" fullWidth size="md" icon={ArrowRight} iconPosition="right">
                  Proceed to Sign In
                </Button>
              </Link>
            </div>
          )}

          {/* Reset Form State */}
          {!isVerifying && tokenValid && !isSuccess && (
            <form onSubmit={handleSubmit} className="space-y-4">
              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-600">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940] transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat new password"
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
                  isLoading={isSubmitting}
                  icon={ArrowRight}
                  iconPosition="right"
                >
                  Set New Password
                </Button>
                <Link to="/login" className="w-full block">
                  <Button type="button" variant="ghost" fullWidth size="sm">
                    Cancel & Return to Login
                  </Button>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
