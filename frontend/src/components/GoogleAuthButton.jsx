import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Info, X, Hash, ArrowRight } from "lucide-react";
import { api, isPlacementRole } from "../services/api";

export function GoogleAuthButton({
  label = "Continue with Google",
  disabled = false,
  admissionNumber = "",
}) {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const [isGsiRendered, setIsGsiRendered] = useState(false);
  const [error, setError] = useState("");
  const [showConfigNotice, setShowConfigNotice] = useState(false);
  const [showAdmissionPrompt, setShowAdmissionPrompt] = useState(false);
  const [pendingCredential, setPendingCredential] = useState(null);
  const [enteredAdmNumber, setEnteredAdmNumber] = useState(admissionNumber || "");
  const [admError, setAdmError] = useState("");
  const [isSubmittingAdm, setIsSubmittingAdm] = useState(false);
  const buttonContainerRef = useRef(null);

  const googleClientId =
    (typeof import.meta !== "undefined" && import.meta.env && import.meta.env.VITE_GOOGLE_CLIENT_ID) ||
    "";


  const handleGoogleCallback = useCallback(
    async (response) => {
      if (!response || !response.credential) {
        setError("No credential returned by Google. Please try again.");
        return;
      }

      setIsLoading(true);
      setError("");

      const admToSubmit = (enteredAdmNumber || admissionNumber || "").trim().toUpperCase();

      try {
        const { user } = await api.auth.googleLogin(
          response.credential,
          admToSubmit || undefined
        );
        const destination = isPlacementRole(user.role)
          ? "/placement/dashboard"
          : "/student/dashboard";
        navigate(destination, { replace: true });
      } catch (err) {
        const msg = err?.message || "Google authentication failed. Please try again.";
        // Check if new student registration requires admission number
        if (msg.toLowerCase().includes("admission number")) {
          setPendingCredential(response.credential);
          setShowAdmissionPrompt(true);
        } else {
          setError(msg);
          if (msg.includes("not configured")) {
            setShowConfigNotice(true);
          }
        }
      } finally {
        setIsLoading(false);
      }
    },
    [navigate, enteredAdmNumber, admissionNumber]
  );

  useEffect(() => {
    if (!googleClientId) return;

    let isSubscribed = true;

    function renderGoogleButton() {
      if (!window.google?.accounts?.id || !buttonContainerRef.current) return;

      try {
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          callback: handleGoogleCallback,
          auto_select: false,
          cancel_on_tap_outside: true,
          use_fedcm_for_prompt: true,
        });

        buttonContainerRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(buttonContainerRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: label.toLowerCase().includes("sign up") ? "signup_with" : "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width: 360,
        });

        if (isSubscribed) {
          setIsGsiRendered(true);
        }
      } catch (err) {
        console.warn("Failed to render Google button:", err);
      }
    }

    const existingScript = document.getElementById("google-gsi-script");
    if (!existingScript) {
      const script = document.createElement("script");
      script.id = "google-gsi-script";
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      script.onload = () => renderGoogleButton();
      document.body.appendChild(script);
    } else if (window.google?.accounts?.id) {
      renderGoogleButton();
    } else {
      existingScript.addEventListener("load", renderGoogleButton);
      return () => {
        isSubscribed = false;
        existingScript.removeEventListener("load", renderGoogleButton);
      };
    }

    return () => {
      isSubscribed = false;
    };
  }, [googleClientId, label, handleGoogleCallback]);

  const handlePlaceholderClick = () => {
    setError("");
    if (!googleClientId) {
      setShowConfigNotice(true);
      return;
    }

    if (window.google?.accounts?.id) {
      window.google.accounts.id.prompt((notification) => {
        if (notification.isNotDisplayed() || notification.isSkippedMoment()) {
          console.info("Google prompt skipped or dismissed:", notification.getNotDisplayedReason?.());
        }
      });
    } else {
      setError("Google authentication service is loading. Please try again in a moment.");
    }
  };

  const handleCompleteAdmissionRegistration = async (e) => {
    e.preventDefault();
    setAdmError("");

    const cleaned = (enteredAdmNumber || admissionNumber || "").trim().toUpperCase();
    if (!cleaned) {
      setAdmError("Please enter your college admission number.");
      return;
    }

    const admRegex = /^[0-9]{4}[A-Z]{4}[0-9]{3}$/;
    if (!admRegex.test(cleaned)) {
      setAdmError("Expected format: 4 digits year, 4 uppercase letters, 3 digits roll (e.g. 2024BTCS073).");
      return;
    }

    if (!pendingCredential) {
      setAdmError("Google authentication session expired. Please sign in again.");
      return;
    }

    setIsSubmittingAdm(true);
    try {
      const { user } = await api.auth.googleLogin(pendingCredential, cleaned);
      setShowAdmissionPrompt(false);
      setPendingCredential(null);
      const destination = isPlacementRole(user.role)
        ? "/placement/dashboard"
        : "/student/dashboard";
      navigate(destination, { replace: true });
    } catch (err) {
      setAdmError(err?.message || "Failed to complete registration with this admission number.");
    } finally {
      setIsSubmittingAdm(false);
    }
  };

  return (
    <>
      <div className="w-full">
        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs text-rose-600">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            {error.includes("not configured") && (
              <button
                type="button"
                onClick={() => setShowConfigNotice(true)}
                className="underline font-semibold cursor-pointer shrink-0"
              >
                Setup Guide
              </button>
            )}
          </div>
        )}

        {/* Loading Spinner during authentication */}
        {isLoading && (
          <div className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-[#E2E8F0] bg-slate-50 text-[#181818] text-sm font-semibold">
            <div className="w-4 h-4 border-2 border-slate-300 border-t-[#011940] rounded-full animate-spin" />
            <span>Authenticating with Google...</span>
          </div>
        )}

        {/* Official Google Identity Services Rendered Button */}
        <div
          ref={buttonContainerRef}
          className={`w-full flex justify-center [&>div]:!w-full [&>div>iframe]:!w-full ${
            !isGsiRendered || isLoading ? "hidden" : ""
          }`}
        />

        {/* Fallback / Loading / Unconfigured Placeholder Button */}
        {(!isGsiRendered || !googleClientId) && !isLoading && (
          <button
            type="button"
            onClick={handlePlaceholderClick}
            disabled={disabled || isLoading}
            className="w-full flex items-center justify-center gap-3 py-2.5 px-4 rounded-xl border border-[#E2E8F0] bg-white hover:bg-slate-50 text-[#181818] text-sm font-semibold shadow-xs hover:shadow-sm transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>{googleClientId ? "Loading Google Sign-In..." : label}</span>
          </button>
        )}
      </div>

      {/* Mandatory Admission Number Prompt for New Student Google Sign-Up */}
      {showAdmissionPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#011940]/60 backdrop-blur-sm"
        >
          <div className="w-full max-w-md bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 text-[#181818] relative">
            <div className="flex items-start justify-between pb-2 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FBB72E]/20 text-[#011940] flex items-center justify-center shrink-0">
                  <Hash className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#011940]">
                    Complete Student Registration
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    College Admission Number Required
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAdmissionPrompt(false);
                  setPendingCredential(null);
                }}
                className="text-[#64748B] hover:text-[#181818] p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#475569] leading-relaxed">
              Your Google identity has been verified. To complete your student profile on Hirenza, enter your official college admission number.
            </p>

            {admError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-xs text-rose-600">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{admError}</span>
              </div>
            )}

            <form onSubmit={handleCompleteAdmissionRegistration} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#181818] mb-1.5">
                  Admission Number <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Hash className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    maxLength={11}
                    value={enteredAdmNumber}
                    onChange={(e) => {
                      setEnteredAdmNumber(e.target.value.toUpperCase());
                      setAdmError("");
                    }}
                    placeholder="e.g. 2024BTCS073"
                    className="w-full bg-[#F5F7FB] border border-[#E2E8F0] rounded-xl pl-10 pr-4 py-2.5 text-sm uppercase text-[#181818] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#011940] focus:border-[#011940]"
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#64748B]">
                  Format: 4 digits year, 4 uppercase letters, 3 digits roll (e.g. 2024BTCS073)
                </p>
              </div>

              <button
                type="submit"
                disabled={isSubmittingAdm}
                className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#011940] text-white text-xs font-semibold hover:bg-[#072658] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isSubmittingAdm ? (
                  <div className="w-4 h-4 border-2 border-slate-300 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Finish Account Setup</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Google Setup Configuration Modal */}
      {showConfigNotice && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#011940]/60 backdrop-blur-sm"
          onClick={() => setShowConfigNotice(false)}
        >
          <div
            className="w-full max-w-lg bg-white border border-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 text-[#181818] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between pb-2 border-b border-[#E2E8F0]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Info className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#011940]">
                    Google OAuth Setup & Configuration
                  </h3>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Production Google Client ID Configuration Guide
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowConfigNotice(false)}
                className="text-[#64748B] hover:text-[#181818] p-1 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-[#475569] space-y-3 leading-relaxed">
              <p>
                The Hirenza backend <code>/api/v1/auth/google</code> endpoint and token verification logic are fully implemented and tested.
              </p>

              <div>
                <p className="font-semibold text-[#181818] mb-1">1. Environment Variables:</p>
                <div className="p-3 bg-slate-900 text-slate-100 rounded-xl font-mono text-[11px] space-y-1">
                  <div># frontend/.env</div>
                  <div className="text-emerald-400">VITE_GOOGLE_CLIENT_ID=&quot;your-client-id.apps.googleusercontent.com&quot;</div>
                  <div className="pt-2"># backend/.env</div>
                  <div className="text-emerald-400">GOOGLE_CLIENT_ID=&quot;your-client-id.apps.googleusercontent.com&quot;</div>
                </div>
              </div>

              <div>
                <p className="font-semibold text-[#181818] mb-1">2. Google Cloud Console Settings:</p>
                <ul className="list-disc pl-5 space-y-1 text-slate-600">
                  <li>Application type: <strong>Web application</strong></li>
                  <li>
                    Authorized JavaScript origins: add <strong>http://localhost:5173</strong> and <strong>http://localhost:8000</strong> (no trailing slash).
                  </li>
                  <li>
                    OAuth Consent Screen: If Publishing status is <strong>Testing</strong>, ensure your test Google account email is listed under <strong>Test users</strong>.
                  </li>
                </ul>
              </div>

              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px]">
                <strong>Important:</strong> After updating <code>.env</code> files, restart both Vite dev server and the backend Uvicorn server to load the new values.
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowConfigNotice(false)}
              className="w-full py-2.5 rounded-xl bg-[#011940] text-white text-xs font-semibold hover:bg-[#072658] transition-colors cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default GoogleAuthButton;
