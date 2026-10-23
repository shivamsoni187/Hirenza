import { api, isPlacementRole } from './services/api';
import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';

// Shared UI Components
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';

// Application Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import StudentDashboard from './pages/StudentDashboard';
import ResumeUpload from './pages/ResumeUpload';
import PlacementDashboard from './pages/PlacementDashboard';
import JobManagement from './pages/JobManagement';
import CandidateRankings from './pages/CandidateRankings';
import MatchResults from './pages/MatchResults';
import SkillGapAnalysis from './pages/SkillGapAnalysis';
import InterviewPrep from './pages/InterviewPrep';
import LearningRoadmap from './pages/LearningRoadmap';
import ResetPassword from './pages/ResetPassword';
import NotFound from './pages/NotFound';

// Layout wrapper for Authenticated / Dashboard views
function DashboardLayout({ currentRole, onRoleSwitch }) {
  return (
    <div className="h-screen bg-[#F5F7FB] text-[#181818] flex flex-col overflow-hidden">
      <Navbar currentRole={currentRole} onRoleSwitch={onRoleSwitch} />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar role={currentRole} />
        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// Layout wrapper for Public views (Landing, Auth)
function PublicLayout({ currentRole, onRoleSwitch }) {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register' || location.pathname === '/reset-password';

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#181818] flex flex-col">
      {!isAuthPage && <Navbar currentRole={currentRole} onRoleSwitch={onRoleSwitch} />}
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

export function App() {
  const [currentRole, setCurrentRole] = useState(() => {
    return api.auth.getRole();
  });

  useEffect(() => {
    const syncAuth = () => {
      const active = api.auth.getRole();
      setCurrentRole(active);
    };

    window.addEventListener('hirenza_auth_change', syncAuth);
    window.addEventListener('placera_auth_change', syncAuth);
    window.addEventListener('storage', syncAuth);

    return () => {
      window.removeEventListener('hirenza_auth_change', syncAuth);
      window.removeEventListener('placera_auth_change', syncAuth);
      window.removeEventListener('storage', syncAuth);
    };
  }, []);

  const handleRoleSwitch = (newRole) => {
    setCurrentRole(newRole);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Root & Auth Routes */}
        <Route element={<PublicLayout currentRole={currentRole} onRoleSwitch={handleRoleSwitch} />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* Student Portal Routes */}
        <Route element={<DashboardLayout currentRole={currentRole} onRoleSwitch={handleRoleSwitch} />}>
          <Route
            path="/student"
            element={<ProtectedRoute requiredRole="student" />}
          >
            <Route index element={<Navigate to="/student/dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="resume-upload" element={<ResumeUpload />} />
            <Route path="skill-gap" element={<SkillGapAnalysis />} />
            <Route path="roadmap" element={<LearningRoadmap />} />
            <Route path="interview-prep" element={<InterviewPrep />} />
            <Route path="match-results" element={<MatchResults />} />
          </Route>

          {/* Placement Cell Portal Routes */}
          <Route
            path="/placement"
            element={<ProtectedRoute requiredRole="placement" />}
          >
            <Route index element={<Navigate to="/placement/dashboard" replace />} />
            <Route path="dashboard" element={<PlacementDashboard />} />
            <Route path="jobs" element={<JobManagement />} />
            <Route path="rankings" element={<CandidateRankings />} />
            <Route path="match-results" element={<MatchResults />} />
          </Route>

          {/* Direct Convenience Aliases */}
          <Route path="/dashboard" element={<Navigate to={isPlacementRole(currentRole) ? "/placement/dashboard" : "/student/dashboard"} replace />} />
          <Route path="/resume" element={<Navigate to="/student/resume-upload" replace />} />
          <Route path="/skill-gap" element={<Navigate to="/student/skill-gap" replace />} />
          <Route path="/roadmap" element={<Navigate to="/student/roadmap" replace />} />
          <Route path="/interview" element={<Navigate to="/student/interview-prep" replace />} />
          <Route path="/jobs" element={<Navigate to="/placement/jobs" replace />} />
          <Route path="/drives" element={<Navigate to="/placement/jobs" replace />} />
          <Route path="/rankings" element={<Navigate to="/placement/rankings" replace />} />
          <Route path="/forgot-password" element={<Navigate to="/login" replace />} />

          {/* 404 Catch-All */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
