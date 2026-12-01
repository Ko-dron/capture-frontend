import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { X } from 'lucide-react';
import { events } from '../../services/ora';

const POLL_MS = 5000;
const ROTATE_MS = 6000;

export default function WallPresent() {
  const { eventId } = useParams();
  const [wall, setWall] = useState(null);
  const [queue, setQueue] = useState([]); // newest first
  const [hero, setHero] = useState(0);
  const seen = useRef(new Set());
  const [chrome, setChrome] = useState(true);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      try {
        const w = await events.wall(eventId);
        if (!alive) return;
        setWall(w);
        const fresh = w.media.filter((m) => !seen.current.has(m.id));
        fresh.forEach((m) => seen.current.add(m.id));
        if (fresh.length) setQueue((q) => [...fresh, ...q].slice(0, 60));
      } catch { /* keep showing what we have */ }
    };
    tick();
    const t = setInterval(tick, POLL_MS);
    return () => { alive = false; clearInterval(t); };
  }, [eventId]);

  useEffect(() => {
    if (wall) document.title = `${wall.event_name} · Live wall`;
  }, [wall]);

  useEffect(() => {
    if (queue.length < 2) return undefined;
    const t = setInterval(() => setHero((h) => (h + 1) % queue.length), ROTATE_MS);
    return () => clearInterval(t);
  }, [queue.length]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.();
      }
    };
    let hide;
    const onMove = () => { setChrome(true); clearTimeout(hide); hide = setTimeout(() => setChrome(false), 2500); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousemove', onMove);
    onMove();
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousemove', onMove); clearTimeout(hide); };
  }, []);

  const main = queue[hero % Math.max(queue.length, 1)];
  const side = queue.filter((m) => m !== main).slice(0, 2);

  return (
    <div className="fixed inset-0 bg-night text-night-text flex gap-[3vw] p-[3vw] cursor-none select-none" style={chrome ? { cursor: 'default' } : undefined}>
      <div className="flex-1 grid grid-cols-[2fr_1fr] grid-rows-2 gap-[1.2vw] min-w-0">
        <div className="row-span-2 rounded-2xl overflow-hidden relative bg-night-2">
          <AnimatePresence mode="popLayout">
            {main && (
              <motion.div key={main.id} className="absolute inset-0"
                initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1, transition: { duration: 1.1, ease: [0.4, 0, 0.2, 1] } }}
                exit={{ opacity: 0, transition: { duration: 0.8 } }}>
                <img src={main.url} alt="" className="w-full h-full object-cover animate-drift" />
                {main.guest?.name && (
                  <span className="absolute left-5 bottom-5 px-4 py-2 rounded-full bg-night/75 text-lg font-semibold">{main.guest.name}</span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {[0, 1].map((slot) => (
          <div key={slot} className="rounded-2xl overflow-hidden relative bg-night-2">
            <AnimatePresence mode="popLayout">
              {side[slot] && (
                <motion.img key={side[slot].id} src={side[slot].thumbnail_url || side[slot].url} alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  initial={{ opacity: 0, y: 28, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.7, ease: [0.2, 0.8, 0.2, 1], delay: slot * 0.15 } }}
                  exit={{ opacity: 0, transition: { duration: 0.5 } }} />
              )}
            </AnimatePresence>
          </div>
        ))}
      </div>
      <aside className="w-[22vw] min-w-[220px] flex flex-col justify-between">
        <div className="flex flex-col gap-4">
          <span className="chip bg-night-2 text-night-text self-start"><span className="w-2 h-2 rounded-full bg-coral animate-pulse-dot" />Live</span>
          <h1 className="text-[clamp(32px,3.8vw,64px)] leading-none font-bold tracking-[-0.03em]">{wall?.event_name || ' '}</h1>
          <span className="font-mono text-night-muted">{wall ? `${wall.total_approved} photos so far` : 'Loading…'}</span>
        </div>
        {wall && (
          <div className="bg-paper text-ink rounded-2xl p-5 flex flex-col gap-3">
            <QRCodeSVG value={wall.upload_url} size={160} fgColor="#14302E" bgColor="#FFF5EE" className="w-full h-auto max-w-[180px]" />
            <span className="font-semibold text-lg leading-snug">Scan to add your photos</span>
            <span className="text-[13px] text-ink-2">Only approved photos appear here.</span>
          </div>
        )}
      </aside>
      {chrome && (
        <Link to={`/events/${eventId}/wall`} aria-label="Close live wall"
          className="absolute top-4 right-4 w-11 h-11 rounded-full bg-night-2 flex items-center justify-center">
          <X size={20} />
        </Link>
      )}
    </div>
  );
}
