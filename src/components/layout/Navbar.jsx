import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogIn, UserPlus, LogOut } from 'lucide-react';
import { LogoIcon, LogoFull } from '../brand/Logo';

export default function Navbar() {
  const location = useLocation();
  const { isAuthenticated, user, logout } = useAuth();

  // Hide navbar on camera page, share view, and dashboard (has its own nav)
  const hiddenPaths = ['/upload/', '/share/', '/dashboard'];
  if (hiddenPaths.some((p) => location.pathname.startsWith(p))) {
    return null;
  }

  return (
    <nav className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <Link to={isAuthenticated ? '/dashboard' : '/'}>
          <span className="hidden sm:block"><LogoFull iconSize={32} /></span>
          <span className="sm:hidden"><LogoIcon size={32} /></span>
        </Link>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <span className="text-sm text-text-secondary hidden sm:inline">
                {user?.event_name}
              </span>
              <Link
                to="/dashboard"
                className="text-sm text-text-secondary hover:text-primary font-medium transition-colors"
              >
                Dashboard
              </Link>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-text-secondary hover:text-danger text-sm font-medium transition-colors"
              >
                <LogOut size={16} />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="flex items-center gap-1.5 text-text-secondary hover:text-primary transition-colors text-sm font-medium"
              >
                <LogIn size={16} />
                Sign In
              </Link>
              <Link
                to="/register"
                className="flex items-center gap-1.5 bg-accent text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
              >
                <UserPlus size={16} />
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
