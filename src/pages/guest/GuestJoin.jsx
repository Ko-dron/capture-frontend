import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Camera, Images, Lock } from 'lucide-react';
import Logo from '../../components/ui/Logo';
import Spinner, { PageSpinner } from '../../components/ui/Spinner';
import RollPicker from '../../components/guest/RollPicker';
import { guest } from '../../services/ora';
import { getGuest, saveGuest } from '../../services/guestSession';
import { createQueue } from '../../services/uploadQueue';
import { apiError } from '../../utils/format';
import { ease } from '../../lib/motion';

const tiles = [
  ['from-[#E9B98F] to-[#9C5B3B]', -7, '4%', 20],
  ['from-[#F1D7B6] to-[#C27B54]', 2, '32%', 0],
  ['from-[#E4C9C2] to-[#8F5E5A]', 8, '58%', 26],
];

export default function GuestJoin() {
  const { eventToken } = useParams();
  const navigate = useNavigate();
  const roll = useRef(null);
  const [ev, setEv] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const [existing] = useState(() => getGuest(eventToken));
  const [name, setName] = useState(existing?.name || '');
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    guest.event(eventToken)
      .then((e) => { setEv(e); document.title = `${e.event_name} · Ora`; })
      .catch(() => setInvalid(true));
  }, [eventToken]);

  const ensureJoined = async () => {
    if (existing && existing.name === name.trim()) return existing;
    const s = await guest.join(eventToken, name.trim());
    saveGuest(eventToken, s);
    return s;
  };

  const openCamera = async (e) => {
    e?.preventDefault();
    if (!name.trim()) { setError('Add your first name so the host knows who took what.'); return; }
    setBusy('camera'); setError('');
    try { await ensureJoined(); navigate(`/e/${eventToken}/camera`); } catch (err) { setError(apiError(err)); setBusy(null); }
  };

  const pickRoll = () => {
    if (!name.trim()) { setError('Add your first name so the host knows who took what.'); return; }
    setError('');
    roll.current?.click();
  };

  const onFiles = async (files) => {
    setBusy('roll');
    try {
      const s = await ensureJoined();
      const q = createQueue(eventToken, () => s.guest_token);
      for (const f of files) await q.add(f, { origin: 'roll', name: f.name });
      q.destroy();
      navigate(`/e/${eventToken}/mine`);
    } catch (err) { setError(apiError(err)); setBusy(null); }
  };

  if (invalid) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-8 text-center">
        <Logo />
        <h1 className="text-3xl font-bold mt-6">This link isn’t working</h1>
        <p className="text-ink-2">The event may have ended or the QR code is incomplete. Ask the host for a fresh one.</p>
      </div>
    );
  }
  if (!ev) return <PageSpinner />;

  const ended = ev.status === 'ended';

  return (
    <div className="min-h-[100dvh] max-w-md mx-auto flex flex-col gap-7 px-6 pt-safe pb-safe">
      <div className="pt-6"><Logo size={22} /></div>

      <div className="relative h-[200px]" aria-hidden="true">
        {tiles.map(([g, r, left, top], i) => (
          <motion.div key={i}
            initial={{ opacity: 0, y: 30, rotate: r * 1.6 }}
            animate={{ opacity: 1, y: 0, rotate: r, transition: { delay: 0.1 + i * 0.08, duration: 0.6, ease: ease.out } }}
            className={`absolute w-[34%] h-40 rounded-xl border-[5px] border-white shadow-lift bg-gradient-to-br ${g}`} style={{ left, top }} />
        ))}
      </div>

      <div className="flex flex-col gap-2">
        <span className="text-ink-3">{ended ? 'This event has ended' : 'Add your photos to'}</span>
        <h1 className="text-[44px] leading-none font-bold tracking-[-0.03em]">{ev.event_name}</h1>
        {ev.settings.disposable_mode && !ended && (
          <span className="text-sm text-ink-2 mt-1">Disposable camera: {ev.settings.shot_limit ?? 'unlimited'} shots each, developed later.</span>
        )}
      </div>

      {!ended && (
        <form onSubmit={openCamera} className="flex flex-col gap-2">
          <label htmlFor="gname" className="label">Your first name</label>
          <input id="gname" className="input h-[52px] text-[17px]" value={name} maxLength={40} autoComplete="given-name"
            onChange={(e) => { setName(e.target.value); setError(''); }} placeholder="Yaw" />
          {error ? <p role="alert" className="text-[13px] font-medium text-coral-ink">{error}</p>
            : <p className="text-[13px] text-ink-3">So {ev.host_name || 'the host'} knows who took what. No account needed.</p>}
        </form>
      )}

      <div className="mt-auto flex flex-col gap-2.5 pb-4">
        {!ended && (
          <>
            <button onClick={openCamera} disabled={!!busy} className="btn-primary btn-lg w-full">
              {busy === 'camera' ? <Spinner size={20} /> : <><Camera size={20} /> Open camera</>}
            </button>
            {!ev.settings.disposable_mode && (
              <button onClick={pickRoll} disabled={!!busy} className="btn-ghost btn-lg w-full">
                {busy === 'roll' ? <Spinner size={20} /> : <><Images size={20} /> Choose from camera roll</>}
              </button>
            )}
            <RollPicker ref={roll} onFiles={onFiles} />
          </>
        )}
        {existing && (
          <button onClick={() => navigate(`/e/${eventToken}/mine`)} className="h-11 text-[15px] font-semibold text-teal">See my photos</button>
        )}
        <p className="flex gap-2.5 items-start pt-3 text-[13px] leading-relaxed text-ink-2">
          <Lock size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
          Only {ev.host_name || 'the host'} sees what you add. Other guests can’t browse your photos.
        </p>
      </div>
    </div>
  );
}
