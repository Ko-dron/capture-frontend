import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import QRDisplay from '../components/qr/QRDisplay';
import MediaGrid from '../components/gallery/MediaGrid';
import ShareLinksPanel from '../components/share/ShareLinksPanel';
import { LogoIcon, LogoFull } from '../components/brand/Logo';
import {
  QrCode,
  Image,
  Share2,
  LogOut,
  ChevronRight,
  Sparkles,
  Sun,
  Moon,
  Camera,
  Video as VideoIcon,
  Upload,
} from 'lucide-react';
import useMedia from '../hooks/useMedia';

const SECTIONS = [
  { id: 'qr', label: 'QR Code', icon: QrCode },
  { id: 'gallery', label: 'Gallery', icon: Image },
  { id: 'share', label: 'Share Links', icon: Share2 },
];

function StatCard({ icon: Icon, label, value, color, delay }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value === 0) return;
    let start = 0;
    const step = Math.max(1, Math.ceil(value / 30));
    const timer = setInterval(() => {
      start += step;
      if (start >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(start);
      }
    }, 30);
    return () => clearInterval(timer);
  }, [value]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4, ease: 'easeOut' }}
      className="bg-white dark:bg-dark-surface rounded-xl border border-gray-200 dark:border-dark-border p-4 flex items-center gap-3"
    >
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={18} className="text-white" />
      </div>
      <div>
        <p className="text-2xl font-bold text-primary">{display}</p>
        <p className="text-xs text-text-secondary">{label}</p>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [activeSection, setActiveSection] = useState('qr');
  const { stats, fetchStats } = useMedia();

  useEffect(() => { document.title = 'Dashboard — Capture'; }, []);
  useEffect(() => { fetchStats(); }, []);

  const renderContent = () => {
    switch (activeSection) {
      case 'qr':
        return <QRDisplay />;
      case 'gallery':
        return <MediaGrid />;
      case 'share':
        return <ShareLinksPanel />;
      default:
        return <QRDisplay />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg transition-colors duration-300">
      <div className="flex min-h-screen">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex w-72 bg-white dark:bg-dark-surface border-r border-gray-200 dark:border-dark-border flex-col fixed inset-y-0 left-0 z-10">
          {/* Logo & Event Info */}
          <div className="p-6 border-b border-gray-100 dark:border-dark-border">
            <div className="mb-4">
              <LogoFull iconSize={36} />
            </div>
            <div className="bg-gray-50 dark:bg-dark-bg rounded-lg p-3">
              <p className="text-sm font-semibold text-primary truncate">{user?.event_name}</p>
              <p className="text-xs text-text-secondary capitalize mt-0.5">{user?.event_type} Event</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-1" aria-label="Dashboard navigation">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                aria-label={label}
                aria-current={activeSection === id ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group
                  ${activeSection === id
                    ? 'bg-accent/10 text-accent border-l-[3px] border-accent'
                    : 'text-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg hover:text-primary'
                  }`}
              >
                <Icon size={20} />
                <span className="flex-1 text-left">{label}</span>
                {activeSection === id && (
                  <ChevronRight size={16} className="opacity-50" />
                )}
              </button>
            ))}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-100 dark:border-dark-border space-y-3">
            {/* Dark mode toggle */}
            <button
              onClick={toggleTheme}
              className="w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium
                text-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg hover:text-primary transition-all duration-200"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun size={18} /> : <Moon size={18} />}
              <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <div className="flex items-center justify-between">
              <div className="min-w-0">
                <p className="text-sm font-medium text-primary truncate">@{user?.username}</p>
              </div>
              <button
                onClick={logout}
                className="p-2 text-text-secondary hover:text-danger hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg transition-all duration-200"
                aria-label="Logout"
              >
                <LogOut size={18} />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 md:ml-72 pb-20 md:pb-0">
          {/* Top Header */}
          <header className="bg-white dark:bg-dark-surface border-b border-gray-200 dark:border-dark-border px-6 py-5 md:px-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-primary">
                  {SECTIONS.find((s) => s.id === activeSection)?.label}
                </h1>
                <p className="text-sm text-text-secondary mt-0.5">
                  {activeSection === 'qr' && 'Share your event QR code with guests'}
                  {activeSection === 'gallery' && 'View and manage your event media'}
                  {activeSection === 'share' && 'Manage your gallery share links'}
                </p>
              </div>

              {/* Mobile logo + theme toggle */}
              <div className="md:hidden flex items-center gap-2">
                <button
                  onClick={toggleTheme}
                  className="p-2 text-text-secondary rounded-lg"
                  aria-label="Toggle theme"
                >
                  {isDark ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <LogoIcon size={28} />
              </div>
            </div>
          </header>

          {/* Content Area */}
          <div className="p-6 md:p-8 max-w-4xl">
            {/* Welcome banner + stats */}
            {activeSection === 'qr' && (
              <>
                <motion.div
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="bg-gradient-to-r from-accent to-indigo-600 rounded-xl p-6 mb-6 text-white"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                      <Sparkles size={20} />
                    </div>
                    <div>
                      <h2 className="font-semibold text-lg">Welcome back, @{user?.username}!</h2>
                      <p className="text-indigo-100 text-sm mt-1">
                        Your event <span className="font-medium text-white">{user?.event_name}</span> is live. Share the QR code with your guests to start collecting moments.
                      </p>
                    </div>
                  </div>
                </motion.div>

                {/* Stats cards */}
                {stats && (
                  <div className="grid grid-cols-3 gap-3 mb-6">
                    <StatCard icon={Upload} label="Total Uploads" value={stats.total_uploads} color="bg-accent" delay={0.1} />
                    <StatCard icon={Camera} label="Photos" value={stats.total_photos} color="bg-green-500" delay={0.2} />
                    <StatCard icon={VideoIcon} label="Videos" value={stats.total_videos} color="bg-purple-500" delay={0.3} />
                  </div>
                )}
              </>
            )}

            {renderContent()}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white dark:bg-dark-surface border-t border-gray-200 dark:border-dark-border z-20" aria-label="Mobile navigation">
        <div className="flex justify-around py-2">
          {SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveSection(id)}
              aria-label={label}
              aria-current={activeSection === id ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 px-4 py-2 rounded-lg transition-all duration-200 min-w-[72px]
                ${activeSection === id
                  ? 'text-accent'
                  : 'text-text-secondary'
                }`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-medium">{label}</span>
            </button>
          ))}
          <button
            onClick={logout}
            aria-label="Logout"
            className="flex flex-col items-center gap-0.5 px-4 py-2 rounded-lg text-text-secondary hover:text-danger transition-all duration-200 min-w-[72px]"
          >
            <LogOut size={20} />
            <span className="text-[10px] font-medium">Logout</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
