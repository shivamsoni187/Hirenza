import { Navigate, useLocation, Outlet, Link } from 'react-router-dom';
import { ShieldAlert, ArrowRight, UserCheck } from 'lucide-react';
import { api } from '../services/api';
import Button from './Button';

export function ProtectedRoute({ requiredRole, children }) {
  const location = useLocation();
  const token = localStorage.getItem('placera_auth_token') || localStorage.getItem('sb_auth_token');
  const userRole = api.auth.getRole();

  // If no auth token, redirect to login
  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // If a role is required and doesn't match
  if (requiredRole && userRole !== requiredRole) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center shadow-2xl space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white mb-2">Role Access Required</h2>
            <p className="text-sm text-slate-400">
              This portal requires <span className="text-amber-400 font-semibold uppercase">{requiredRole}</span> privileges. You are currently browsing in <span className="text-indigo-400 font-semibold uppercase">{userRole}</span> mode.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button
              variant="primary"
              onClick={() => {
                localStorage.setItem('placera_user_role', requiredRole);
                localStorage.setItem('sb_user_role', requiredRole);
                window.location.reload();
              }}
              icon={UserCheck}
            >
              Switch to {requiredRole === 'placement' ? 'Placement Cell' : 'Student'} Mode
            </Button>
            <Link
              to={userRole === 'placement' ? '/placement/dashboard' : '/student/dashboard'}
              className="text-xs text-slate-400 hover:text-white flex items-center justify-center gap-1.5 py-1"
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
