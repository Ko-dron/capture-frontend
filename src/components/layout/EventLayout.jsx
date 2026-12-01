import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useParams, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, Images, MonitorPlay, Link2, Settings } from 'lucide-react';
import TopBar from './TopBar';
import { PageSpinner } from '../ui/Spinner';
import EmptyState from '../ui/EmptyState';
import { events as eventsApi } from '../../services/ora';
import { page } from '../../lib/motion';

export default function EventLayout() {
  const { eventId } = useParams();
  const location = useLocation();
  const [event, setEvent] = useState(null);
  const [all, setAll] = useState([]);
  const [error, setError] = useState(null);

  const refresh = useCallback(() => Promise.all([eventsApi.get(eventId), eventsApi.list()])
    .then(([ev, list]) => { setEvent(ev); setAll(list); setError(null); })
    .catch((e) => setError(e?.response?.status === 404 ? 'missing' : 'error')), [eventId]);

  useEffect(() => {
    Promise.all([eventsApi.get(eventId), eventsApi.list()])
      .then(([ev, list]) => { setEvent(ev); setAll(list); setError(null); })
      .catch((e) => setError(e?.response?.status === 404 ? 'missing' : 'error'));
  }, [eventId]);

  useEffect(() => {
    if (event) document.title = `${event.name} · Ora`;
  }, [event]);

  const nav = [
    { to: '', label: 'Overview', icon: Home, end: true },
    { to: 'photos', label: 'Photos', icon: Images, badge: event?.stats.pending },
    { to: 'wall', label: 'Live wall', icon: MonitorPlay },
    { to: 'share', label: 'Share', icon: Link2 },
    { to: 'settings', label: 'Settings', icon: Settings },
  ];

  if (error) {
    return (
      <>
        <TopBar />
        <EmptyState title={error === 'missing' ? 'Event not found' : 'Couldn’t load this event'}>
          {error === 'missing' ? 'It may have been deleted.' : 'Check your connection and try again.'}
        </EmptyState>
      </>
    );
  }
  if (!event || event.id !== eventId) return (<><TopBar /><PageSpinner /></>);

  return (
    <div className="min-h-screen">
      <TopBar event={event} events={all} />
      <div className="max-w-[1280px] mx-auto px-4 sm:px-8 py-6 sm:py-8 flex flex-col md:flex-row gap-6 md:gap-8">
        <nav aria-label="Event sections"
          className="md:w-[220px] shrink-0 flex md:flex-col gap-1 overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0 no-scrollbar md:sticky md:top-24 md:self-start">
          {nav.map(({ to, label, icon: Icon, badge, end }) => (
            <NavLink key={label} to={to} end={end}
              className={({ isActive }) => `relative shrink-0 flex items-center gap-3 h-11 px-3.5 rounded-xl text-[15px] transition-colors ${isActive ? 'text-white font-semibold' : 'text-ink-2 font-medium hover:bg-peach/70'}`}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-teal" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  <Icon size={18} className="relative" aria-hidden="true" />
                  <span className="relative flex-1 whitespace-nowrap">{label}</span>
                  {badge > 0 && <span className={`relative text-xs font-semibold rounded-full px-2 py-0.5 ${isActive ? 'bg-white text-teal-dark' : 'bg-coral-soft text-coral-ink'}`}>{badge}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <main className="flex-1 min-w-0">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} {...page}>
              <Outlet context={{ event, refresh, setEvent }} />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
