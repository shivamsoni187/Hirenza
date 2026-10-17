import { Link } from 'react-router-dom';
import { Compass, Home, GraduationCap, Briefcase } from 'lucide-react';
import Button from '../components/Button';

export function NotFound() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4">
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mx-auto shadow-2xl">
          <Compass className="w-12 h-12 animate-pulse" />
        </div>
        <div className="absolute -bottom-2 -right-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs font-bold text-slate-300">
          404
        </div>
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-sm text-slate-400 max-w-md mx-auto mb-8 leading-relaxed">
        The route you are navigating to does not exist or has moved. Explore one of our main portals below:
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/">
          <Button variant="secondary" icon={Home}>
            Homepage
          </Button>
        </Link>
        <Link to="/student/dashboard">
          <Button variant="primary" icon={GraduationCap}>
            Student Portal
          </Button>
        </Link>
        <Link to="/placement/dashboard">
          <Button variant="outline" icon={Briefcase}>
            Placement Cell
          </Button>
        </Link>
      </div>
    </div>
  );
}

export default NotFound;
