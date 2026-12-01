import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown, LogOut, Plus } from 'lucide-react';
import Logo, { LogoMark } from '../ui/Logo';
import { LivePill } from '../ui/Pills';
import { useAuth } from '../../context/AuthContext';
import { ease } from '../../lib/motion';

function useClickAway(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open, setOpen]);
  return ref;
}

const menuMotion = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.2, ease: ease.out } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.12, ease: ease.in } },
};

function EventSwitcher({ event, events }) {
  const [open, setOpen] = useState(false);
  const ref = useClickAway(open, setOpen);
  const navigate = useNavigate();
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open}
        className="inline-flex items-center gap-2 h-10 pl-3.5 pr-3 rounded-xl border border-line bg-white font-semibold text-[15px] max-w-[52vw] hover:border-edge transition active:scale-[.98]">
        <span className="truncate">{event.name}</span>
        <ChevronDown size={16} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div {...menuMotion} role="listbox" className="absolute left-0 top-12 z-40 w-72 card shadow-pop p-1.5 origin-top-left">
            {events.map((e) => (
              <button key={e.id} role="option" aria-selected={e.id === event.id}
                onClick={() => { setOpen(false); navigate(`/events/${e.id}`); }}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left hover:bg-peach/60 transition">
                <span className="flex-1 min-w-0">
                  <span className="block font-semibold truncate">{e.name}</span>
                  <span className="block text-xs text-ink-3">{e.stats.photos + e.stats.videos} uploads</span>
                </span>
                {e.id === event.id && <Check size={16} className="text-teal" />}
              </button>
            ))}
            <div className="h-px bg-line my-1" />
            <Link to="/events?new=1" onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-semibold text-teal hover:bg-peach/60 transition">
              <Plus size={16} /> New event
            </Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function AccountMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useClickAway(open, setOpen);
  const initial = (user?.username || '?').slice(0, 1).toUpperCase();
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-label="Account" aria-expanded={open}
        className="w-10 h-10 rounded-full border border-edge bg-white font-semibold text-sm hover:bg-peach/60 transition active:scale-95">
        {initial}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div {...menuMotion} className="absolute right-0 top-12 z-40 w-56 card shadow-pop p-1.5 origin-top-right">
            <p className="px-3 py-2 text-sm text-ink-3 truncate">Signed in as <span className="text-ink font-semibold">@{user?.username}</span></p>
            <button onClick={logout} className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left font-semibold hover:bg-coral-soft transition">
              <LogOut size={16} /> Sign out
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function TopBar({ event, events = [] }) {
  return (
    <header className="sticky top-0 z-30 bg-paper/90 backdrop-blur border-b border-line">
      <div className="max-w-[1280px] mx-auto flex items-center justify-between gap-3 px-4 sm:px-8 h-16">
        <div className="flex items-center gap-3 min-w-0">
          {event ? (
            <>
              <Link to="/events" aria-label="All events" className="shrink-0 transition active:scale-95"><LogoMark size={26} /></Link>
              <span className="text-edge" aria-hidden="true">/</span>
              <EventSwitcher event={event} events={events} />
              {event.status === 'live' && <LivePill className="hidden sm:inline-flex" />}
            </>
          ) : (
            <Link to="/events" aria-label="Ora home"><Logo /></Link>
          )}
        </div>
        <AccountMenu />
      </div>
    </header>
  );
}
