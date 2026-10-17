import { Navigate, useLocation, Outlet, Link } from "react-router-dom";
import { ShieldAlert, ArrowRight, UserCheck } from "lucide-react";
import { api } from "../services/api";
import Button from "./Button";

export function ProtectedRoute({ requiredRole, children }) {
  const location = useLocation();
  const token = localStorage.getItem("placera_auth_token") || localStorage.getItem("sb_auth_token");
  const userRole = api.auth.getRole();

  // If no auth token, redirect to login
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If a role is required and does not match
  if (requiredRole && userRole !== requiredRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#F5F7FB]">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-3xl p-8 text-center shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#FBB72E]/20 border border-[#FBB72E]/40 flex items-center justify-center mx-auto text-[#181818]">
            <ShieldAlert className="w-8 h-8 text-[#011940]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#011940] mb-2">Role Access Required</h2>
            <p className="text-sm text-[#64748B]">
              This portal requires <span className="text-[#011940] font-bold uppercase">{requiredRole}</span> privileges. You are currently browsing in <span className="text-[#011940] font-bold uppercase">{userRole}</span> mode.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button
              variant="primary"
              onClick={() => {
                localStorage.setItem("placera_user_role", requiredRole);
                localStorage.setItem("sb_user_role", requiredRole);
                window.location.reload();
              }}
              icon={UserCheck}
            >
              Switch to {requiredRole === "placement" ? "Placement Cell" : "Student"} Mode
            </Button>
            <Link
              to={userRole === "placement" ? "/placement/dashboard" : "/student/dashboard"}
              className="text-xs text-[#64748B] hover:text-[#011940] font-medium flex items-center justify-center gap-1.5 py-1"
            >
              Return to my Dashboard <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return children ? children : <Outlet />;
}

export default ProtectedRoute;
