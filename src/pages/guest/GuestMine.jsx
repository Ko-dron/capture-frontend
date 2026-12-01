import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, ChevronLeft, Images, WifiOff } from 'lucide-react';
import useGuest from '../../hooks/useGuest';
import RollPicker from '../../components/guest/RollPicker';
import Thumb from '../../components/media/Thumb';
import { guest } from '../../services/ora';
import { clearGuest } from '../../services/guestSession';
import { formatDate, formatTime } from '../../utils/format';
import { ease } from '../../lib/motion';

export default function GuestMine() {
  const { eventToken } = useParams();
  const { session, queue, status } = useGuest(eventToken);
  const [ev, setEv] = useState(null);
  const [mine, setMine] = useState(null);
  const roll = useRef(null);
  const navigate = useNavigate();

  const load = useCallback(() => {
    if (!session) return;
    guest.mine(eventToken, session.guest_token).then(setMine).catch(() => setMine((m) => m || { media: [], shots_left: null }));
  }, [eventToken, session]);

  useEffect(() => { guest.event(eventToken).then(setEv).catch(() => {}); load(); }, [eventToken, load]);
  useEffect(() => { if (status.sent) load(); }, [status.sent, load]);

  if (!session) return <Navigate to={`/e/${eventToken}`} replace />;

  const disposable = ev?.settings.disposable_mode;
  const items = mine?.media || [];
  const developing = items.some((m) => !m.developed);
  const shots = status.shotsLeft ?? mine?.shots_left;
  const revealAt = mine?.reveal_at || ev?.settings.reveal_at;

  return (
    <div className="min-h-[100dvh] max-w-md mx-auto flex flex-col gap-5 px-5 pt-safe pb-safe">
      <div className="flex items-center justify-between pt-3">
        <Link to={`/e/${eventToken}`} aria-label="Back" className="w-11 h-11 rounded-full border border-edge bg-white flex items-center justify-center active:scale-95 transition"><ChevronLeft size={20} /></Link>
        <span className="text-sm text-ink-3 truncate px-3">{ev?.event_name}</span>
        <span className="w-11" />
      </div>

      <div className="flex flex-col gap-1">
        <h1 className="text-[34px] leading-tight font-bold">Your photos, {session.name}</h1>
        <span className="text-sm text-ink-3">
          {items.length} added{shots != null ? ` · ${shots} shots left` : ''}
        </span>
      </div>

      {(status.pending > 0 || status.sending) && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card p-4 flex flex-col gap-2" aria-live="polite">
          <div className="flex justify-between text-sm">
            <span className="font-semibold inline-flex items-center gap-2">
              {status.offline ? <><WifiOff size={15} /> Waiting for signal</> : `Sending ${status.pending} ${status.pending === 1 ? 'photo' : 'photos'}`}
            </span>
            {!status.offline && <span className="font-mono text-ink-3">{Math.round(status.progress * 100)}%</span>}
          </div>
          <div className="h-1.5 rounded-full bg-peach overflow-hidden">
            <div className="h-full bg-teal origin-left transition-transform duration-300 ease-out" style={{ transform: `scaleX(${status.offline ? 0.04 : Math.max(0.06, status.progress)})` }} />
          </div>
          <span className="text-[13px] text-ink-3">Weak signal? Keep shooting. They’re saved on your phone and send when you’re back online.</span>
        </motion.div>
      )}
      {status.error === 'rejoin' && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-coral-ink bg-coral-soft rounded-xl px-4 py-3">
          Please join the event again. Your unsent photos are kept.
          <button className="btn-ghost btn-sm" onClick={() => { clearGuest(eventToken); navigate(`/e/${eventToken}`); }}>Join again</button>
        </div>
      )}
      {status.error && status.error !== 'retry' && status.error !== 'rejoin' && (
        <p role="alert" className="text-sm font-medium text-coral-ink bg-coral-soft rounded-xl px-4 py-3">
          {status.error === 'shot_limit' ? 'You’ve used all your shots for this event.' : status.error}
        </p>
      )}

      {mine === null ? (
        <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div key={i} className="aspect-[3/4] rounded-lg skeleton" />)}</div>
      ) : items.length === 0 ? (
        <p className="text-ink-2 py-6">Nothing yet. Your photos will appear here as you take them.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-1.5">
          {items.map((m, i) => (
            <motion.li key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.05, 0.5), duration: 0.35, ease: ease.out } }}>
              {m.developed && m.thumbnail_url ? (
                <Thumb item={m} className="aspect-[3/4] rounded-lg" develop={disposable} />
              ) : (
                <div className="aspect-[3/4] rounded-lg bg-night-2 animate-breathe flex items-center justify-center text-night-muted text-[11px] font-semibold uppercase tracking-[0.06em]">Developing</div>
              )}
            </motion.li>
          ))}
        </ul>
      )}

      {developing && (
        <p className="text-sm leading-relaxed text-ink-2">
          Like a real disposable, your shots develop {revealAt ? `on ${formatDate(revealAt)} at ${formatTime(revealAt)}` : 'after the event'}, fading in the way a print does.
        </p>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pb-4">
        {shots !== 0 && <Link to={`/e/${eventToken}/camera`} className="btn-primary btn-lg w-full"><Camera size={20} /> Take more</Link>}
        {!disposable && <button className="btn-ghost btn-lg w-full" onClick={() => roll.current?.click()}><Images size={20} /> Add from camera roll</button>}
        <RollPicker ref={roll} onFiles={(files) => files.forEach((f) => queue.add(f, { origin: 'roll', name: f.name }))} />
      </div>
    </div>
  );
}
