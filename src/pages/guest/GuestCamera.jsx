import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CameraOff, Images, RefreshCw, WifiOff, X } from 'lucide-react';
import useCamera from '../../hooks/useCamera';
import useGuest from '../../hooks/useGuest';
import RollPicker from '../../components/guest/RollPicker';
import { guest } from '../../services/ora';
import { formatTime } from '../../utils/format';

const ERRORS = {
  camera_denied: ['Camera access is off', 'Allow camera access in your browser settings, then reload. Or pick photos you already took.'],
  no_camera: ['No camera found', 'This device doesn’t seem to have a camera. You can still add photos from your camera roll.'],
  camera_in_use: ['Camera is busy', 'Another app is using the camera. Close it and reload this page.'],
  camera_error: ['Camera didn’t start', 'Reload the page to try again, or pick photos from your camera roll.'],
};

export default function GuestCamera() {
  const { eventToken } = useParams();
  const { session, queue, status } = useGuest(eventToken);
  const [ev, setEv] = useState(null);
  const [mode, setMode] = useState('photo');
  const [serverShots, setServerShots] = useState(session?.shots_left ?? null);
  const [taken, setTaken] = useState(0);
  const [flash, setFlash] = useState(0);
  const [flying, setFlying] = useState(null); // preview url mid-flight
  const [thumb, setThumb] = useState(null);
  const roll = useRef(null);

  // Every capture goes straight into the queue, then flies into the corner.
  const onCapture = (blob, url) => {
    queue?.add(blob, { origin: 'camera' });
    setTaken((n) => n + 1);
    setFlying(url);
    setTimeout(() => { setThumb(url); setFlying(null); }, 520);
  };

  const {
    videoRef, isReady, error: camError, facingMode, isRecording, recordingDuration, maxDuration,
    startCamera, stopCamera, toggleCamera, capturePhoto, startRecording, stopRecording,
  } = useCamera({ onCapture });

  useEffect(() => { guest.event(eventToken).then(setEv).catch(() => {}); }, [eventToken]);
  useEffect(() => {
    if (!session) return undefined;
    guest.mine(eventToken, session.guest_token).then((m) => { setServerShots(m.shots_left); setTaken(0); }).catch(() => {});
    startCamera();
    return () => stopCamera();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Server count once uploads land, minus shots still on their way.
  const base = status.shotsLeft ?? serverShots;
  const shotsLeft = base == null ? null : Math.max(0, base - (status.shotsLeft != null ? status.pending : taken));

  if (!session) return <Navigate to={`/e/${eventToken}`} replace />;

  const disposable = ev?.settings.disposable_mode;
  const out = shotsLeft === 0;

  const shoot = () => {
    if (out || !isReady) return;
    if (mode === 'photo') {
      setFlash((f) => f + 1);
      navigator.vibrate?.(12);
      capturePhoto();
    } else if (isRecording) stopRecording();
    else startRecording();
  };

  const err = camError && ERRORS[camError];

  return (
    <div className="fixed inset-0 bg-night text-night-text flex flex-col select-none">
      <div className="flex items-center justify-between px-4 pt-safe pb-3">
        <Link to={`/e/${eventToken}/mine`} aria-label="Close camera" className="w-11 h-11 rounded-full bg-night-2 flex items-center justify-center active:scale-95 transition"><X size={20} /></Link>
        <span className="font-semibold text-[15px] truncate px-3">{ev?.event_name}</span>
        <span className="h-8 min-w-11 px-3 rounded-full bg-night-2 inline-flex items-center justify-center font-mono text-[13px]" aria-label="Shots left">
          {shotsLeft == null ? (status.pending ? `${status.pending}↑` : '∞') : `${shotsLeft} left`}
        </span>
      </div>

      <div className="relative flex-1 mx-2 rounded-[20px] overflow-hidden bg-night-2">
        {!err && (
          <video ref={videoRef} autoPlay playsInline muted
            className={`absolute inset-0 w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''}`} />
        )}
        {err && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
            <CameraOff size={34} className="text-night-muted" aria-hidden="true" />
            <h1 className="text-2xl font-bold">{err[0]}</h1>
            <p className="text-night-muted text-sm">{err[1]}</p>
            {!disposable && <button className="btn-primary mt-2" onClick={() => roll.current?.click()}><Images size={18} /> Camera roll</button>}
          </div>
        )}
        <AnimatePresence>
          {flash > 0 && <motion.div key={flash} className="absolute inset-0 bg-white pointer-events-none" initial={{ opacity: 0.85 }} animate={{ opacity: 0, transition: { duration: 0.18 } }} />}
        </AnimatePresence>
        <AnimatePresence>
          {flying && (
            <motion.img key={flying} src={flying} alt="" className="absolute inset-0 w-full h-full object-cover pointer-events-none origin-bottom-left"
              initial={{ scale: 1, x: 0, y: 0, borderRadius: 20, opacity: 1 }}
              animate={{ scale: 0.14, x: 20, y: 120, borderRadius: 60, transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] } }}
              exit={{ opacity: 0, transition: { duration: 0.08 } }} />
          )}
        </AnimatePresence>
        {isRecording && (
          <span className="absolute top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-coral text-ink font-mono text-sm font-semibold">
            ● {recordingDuration}s / {maxDuration}s
          </span>
        )}
        <div className="absolute left-3 right-3 bottom-3 flex justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            {status.offline && status.pending > 0 ? (
              <motion.span key="off" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-night/75 text-[13px]">
                <WifiOff size={14} /> Offline · {status.pending} saved, sending when you’re back
              </motion.span>
            ) : out ? (
              <motion.span key="out" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="px-3.5 py-2 rounded-full bg-night/75 text-[13px]">That’s your roll finished. Thanks!</motion.span>
            ) : disposable ? (
              <motion.span key="disp" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="px-3.5 py-2 rounded-full bg-night/75 text-[13px] text-center">
                Disposable mode · photos develop {ev.settings.reveal_at ? `at ${formatTime(ev.settings.reveal_at)}` : 'after the event'}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="flex justify-center gap-6 pt-4 pb-2 text-[13px] font-semibold uppercase tracking-[0.06em]" role="radiogroup" aria-label="Capture mode">
        {['photo', 'video'].map((m) => (
          <button key={m} role="radio" aria-checked={mode === m} disabled={isRecording} onClick={() => setMode(m)}
            className={`h-9 px-2 transition-colors ${mode === m ? 'text-coral' : 'text-night-muted'}`}>{m}</button>
        ))}
      </div>

      <div className="flex items-center justify-between px-8 pt-2 pb-safe mb-4">
        <Link to={`/e/${eventToken}/mine`} aria-label="My photos" className="relative w-12 h-12 rounded-[10px] border-2 border-night-text overflow-hidden bg-night-2 active:scale-95 transition">
          <AnimatePresence>
            {thumb && <motion.img key={thumb} src={thumb} alt="" className={`absolute inset-0 w-full h-full object-cover ${disposable ? 'blur-md brightness-50' : ''}`}
              initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 18 }} />}
          </AnimatePresence>
          {status.sending && <span className="absolute inset-x-0 bottom-0 h-1 bg-teal origin-left" style={{ transform: `scaleX(${Math.max(0.1, status.progress)})` }} />}
        </Link>
        <button onClick={shoot} disabled={out || !isReady} aria-label={mode === 'photo' ? 'Take photo' : isRecording ? 'Stop recording' : 'Start recording'}
          className="group w-20 h-20 rounded-full border-4 border-night-text flex items-center justify-center disabled:opacity-40">
          <span className={`block transition-all duration-150 ease-press group-active:scale-[.86] ${mode === 'video' ? 'bg-coral' : 'bg-night-text group-active:bg-coral'} ${isRecording ? 'w-8 h-8 rounded-lg' : 'w-[62px] h-[62px] rounded-full'}`} />
        </button>
        <button onClick={toggleCamera} aria-label="Switch camera" disabled={!isReady || isRecording}
          className="w-12 h-12 rounded-full bg-night-2 flex items-center justify-center active:scale-95 transition disabled:opacity-40">
          <RefreshCw size={22} />
        </button>
      </div>
      <RollPicker ref={roll} onFiles={(files) => { files.forEach((f) => queue.add(f, { origin: 'roll', name: f.name })); }} />
    </div>
  );
}
