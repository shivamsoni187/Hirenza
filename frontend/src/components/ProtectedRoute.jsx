import { Navigate, useLocation, Outlet, Link, useNavigate } from "react-router-dom";
import { ShieldAlert, ArrowRight, UserCheck } from "lucide-react";
import { api, normalizeRole, isPlacementRole } from "../services/api";
import Button from "./Button";

export function ProtectedRoute({ requiredRole, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const token = localStorage.getItem("placera_auth_token") || localStorage.getItem("sb_auth_token");
  const userRole = normalizeRole(api.auth.getRole());
  const targetRequiredRole = requiredRole ? normalizeRole(requiredRole) : null;

  // If no auth token, redirect to login
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If a role is required and does not match
  if (targetRequiredRole && userRole !== targetRequiredRole) {
    const currentUser = api.auth.getCurrentUser();
    const requiredIsPlacement = isPlacementRole(targetRequiredRole);
    const userIsPlacement = isPlacementRole(userRole);
    const requiredRoleLabel = requiredIsPlacement ? "Placement Officer" : "Student";
    const currentRoleLabel = userIsPlacement ? "Placement Officer" : "Student";
    const myDashboardRoute = userIsPlacement ? "/placement/dashboard" : "/student/dashboard";
    const switchTargetRoute = requiredIsPlacement ? "/placement/dashboard" : "/student/dashboard";

    const handleSwitchRole = () => {
      api.auth.switchRole(targetRequiredRole);
      navigate(switchTargetRoute, { replace: true });
    };

    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6 bg-[#F5F7FB]">
        <div className="max-w-md w-full bg-white border border-[#E2E8F0] rounded-3xl p-8 text-center shadow-xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-[#FBB72E]/20 border border-[#FBB72E]/40 flex items-center justify-center mx-auto text-[#181818]">
            <ShieldAlert className="w-8 h-8 text-[#011940]" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[#011940] mb-2">Role Access Required</h2>
            <p className="text-sm text-[#64748B] leading-relaxed">
              This section requires <span className="text-[#011940] font-bold uppercase">{requiredRoleLabel}</span> privileges.
              You are currently signed in as <strong className="text-[#011940]">{currentUser.name}</strong> with <span className="text-[#011940] font-bold uppercase">{currentRoleLabel}</span> access.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Link to={myDashboardRoute} className="w-full">
              <Button
                variant="primary"
                fullWidth
                icon={ArrowRight}
                iconPosition="right"
              >
                Return to My Dashboard ({currentRoleLabel})
              </Button>
            </Link>
            <Button
              variant="outline"
              fullWidth
              onClick={handleSwitchRole}
              icon={UserCheck}
            >
              Switch to {requiredRoleLabel} Demo Mode
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return children ? children : <Outlet />;
}

export default ProtectedRoute;
