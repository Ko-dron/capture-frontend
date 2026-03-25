import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { LogoFull } from '../components/brand/Logo';

export default function NotFound() {
  useEffect(() => { document.title = 'Page Not Found — Capture'; }, []);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center animate-fade-in">
        <div className="mb-8">
          <LogoFull iconSize={36} className="justify-center mb-8" />
        </div>

        <div className="text-8xl font-bold text-accent/20 mb-4 select-none">404</div>

        <h1 className="text-2xl font-bold text-primary mb-3">Page not found</h1>
        <p className="text-text-secondary leading-relaxed mb-8">
          The page you're looking for doesn't exist or has been moved.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/"
            className="flex items-center gap-2 px-6 py-2.5 bg-accent text-white rounded-lg
              font-medium text-sm hover:bg-indigo-700 transition-colors"
          >
            <Home size={16} />
            Go Home
          </Link>
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-dark-surface
              border border-gray-200 dark:border-dark-border rounded-lg
              font-medium text-sm text-text-secondary hover:bg-gray-50
              dark:hover:bg-dark-bg transition-colors"
          >
            <ArrowLeft size={16} />
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}
