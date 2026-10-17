import { Link } from "react-router-dom";
import { Compass, Home, GraduationCap, Briefcase } from "lucide-react";
import Button from "../components/Button";

export function NotFound() {
  return (
    <div className="min-h-[80vh] flex flex-col items-center justify-center text-center px-4 bg-[#F5F7FB]">
      <div className="relative mb-6">
        <div className="w-24 h-24 rounded-3xl bg-[#011940] border border-[#0f2d5c] flex items-center justify-center text-[#FBB72E] mx-auto shadow-xl">
          <Compass className="w-12 h-12 animate-pulse" />
        </div>
        <div className="absolute -bottom-2 -right-2 px-3 py-1 rounded-full bg-[#FBB72E] text-[#181818] text-xs font-bold shadow-md">
          404
        </div>
      </div>

      <h1 className="text-3xl sm:text-4xl font-extrabold text-[#011940] tracking-tight mb-2">
        Page Not Found
      </h1>
      <p className="text-sm text-[#64748B] max-w-md mx-auto mb-8 leading-relaxed">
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
