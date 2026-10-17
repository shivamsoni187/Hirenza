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
import NotFound from './pages/NotFound';

// Layout wrapper for Authenticated / Dashboard views
function DashboardLayout({ currentRole, onRoleSwitch }) {
  return (
    <div className="min-h-screen bg-[#F5F7FB] text-[#181818] flex flex-col">
      <Navbar currentRole={currentRole} onRoleSwitch={onRoleSwitch} />
      <div className="flex flex-1">
        <Sidebar role={currentRole} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-full overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// Layout wrapper for Public views (Landing, Auth)
function PublicLayout({ currentRole, onRoleSwitch }) {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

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
    return localStorage.getItem('placera_user_role') || localStorage.getItem('sb_user_role') || 'student';
  });

  useEffect(() => {
    // If not seeded, provide a default token so user can immediately preview and explore
    if (!localStorage.getItem('placera_auth_token') && !localStorage.getItem('sb_auth_token')) {
      localStorage.setItem('placera_auth_token', 'demo_token_seed_student');
      localStorage.setItem('placera_user_role', 'student');
      localStorage.setItem('sb_auth_token', 'demo_token_seed_student');
      localStorage.setItem('sb_user_role', 'student');
    }
  }, []);

  const handleRoleSwitch = (newRole) => {
    setCurrentRole(newRole);
    localStorage.setItem('placera_user_role', newRole);
    localStorage.setItem('sb_user_role', newRole);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Root & Auth Routes */}
        <Route element={<PublicLayout currentRole={currentRole} onRoleSwitch={handleRoleSwitch} />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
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
          <Route path="/dashboard" element={<Navigate to={currentRole === "placement" ? "/placement/dashboard" : "/student/dashboard"} replace />} />
          <Route path="/resume" element={<Navigate to="/student/resume-upload" replace />} />
          <Route path="/skill-gap" element={<Navigate to="/student/skill-gap" replace />} />
          <Route path="/roadmap" element={<Navigate to="/student/roadmap" replace />} />
          <Route path="/interview" element={<Navigate to="/student/interview-prep" replace />} />
          <Route path="/jobs" element={<Navigate to="/placement/jobs" replace />} />
          <Route path="/rankings" element={<Navigate to="/placement/rankings" replace />} />

          {/* 404 Catch-All */}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
