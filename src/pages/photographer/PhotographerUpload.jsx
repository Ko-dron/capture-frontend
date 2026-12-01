import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CloudUpload, Lock, RotateCcw, X } from 'lucide-react';
import Logo from '../../components/ui/Logo';
import Field from '../../components/ui/Field';
import { PageSpinner } from '../../components/ui/Spinner';
import { photographer } from '../../services/ora';
import { ACCEPTED_UPLOADS, MAX_PHOTO_SIZE, MAX_VIDEO_SIZE } from '../../utils/constants';
import { apiError, plural } from '../../utils/format';
import { spring } from '../../lib/motion';

const NAME_KEY = 'ora-photographer-name';
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export default function PhotographerUpload() {
  const { token } = useParams();
  const input = useRef(null);
  const [ev, setEv] = useState(null);
  const [invalid, setInvalid] = useState(false);
  const [name, setName] = useState(() => { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } });
  const [files, setFiles] = useState([]); // {id, file, state: queued|sending|done|failed, progress, error}
  const [drag, setDrag] = useState(false);
  const running = useRef(false);
  const filesRef = useRef(files);
  useEffect(() => { filesRef.current = files; }, [files]);

  useEffect(() => {
    photographer.event(token)
      .then((e) => { setEv(e); document.title = `Upload to ${e.event_name} · Ora`; })
      .catch(() => setInvalid(true));
  }, [token]);

  const patch = (id, p) => setFiles((fs) => fs.map((f) => (f.id === id ? { ...f, ...p } : f)));

  const pump = async () => {
    if (running.current) return;
    running.current = true;
    const worker = async () => {
      for (;;) {
        const next = filesRef.current.find((f) => f.state === 'queued');
        if (!next) return;
        next.state = 'sending'; // claim it before the next worker looks
        patch(next.id, { state: 'sending', progress: 0 });
        try {
          await photographer.upload(token, next.file, { name: name.trim() || undefined, clientId: next.id, onProgress: (p) => patch(next.id, { progress: p }) });
          patch(next.id, { state: 'done', progress: 1 });
        } catch (e) {
          if (e?.response?.status === 429) {
            const wait = Number(e.response.headers?.['retry-after'] || 5);
            next.state = 'queued';
            patch(next.id, { state: 'queued' });
            await sleep(wait * 1000);
          } else {
            patch(next.id, { state: 'failed', error: apiError(e) });
          }
        }
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    running.current = false;
  };

  const add = (list) => {
    try { localStorage.setItem(NAME_KEY, name.trim()); } catch { /* private mode */ }
    const items = [...list].map((file) => {
      const tooBig = file.size > (file.type.startsWith('video') ? MAX_VIDEO_SIZE : MAX_PHOTO_SIZE);
      return { id: uuid(), file, state: tooBig ? 'failed' : 'queued', progress: 0, error: tooBig ? 'Too large' : null };
    });
    filesRef.current = [...filesRef.current, ...items];
    setFiles(filesRef.current);
    pump();
  };

  const retry = (id) => {
    filesRef.current = filesRef.current.map((f) => (f.id === id ? { ...f, state: 'queued', error: null } : f));
    setFiles(filesRef.current);
    pump();
  };

  if (invalid) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center gap-4 px-8 text-center">
        <Logo />
        <h1 className="text-3xl font-bold mt-6">This upload link isn’t working</h1>
        <p className="text-ink-2 max-w-sm">The host may have turned it off or replaced it. Ask them for the current link.</p>
      </div>
    );
  }
  if (!ev) return <PageSpinner />;

  const done = files.filter((f) => f.state === 'done').length;
  const active = files.some((f) => f.state === 'queued' || f.state === 'sending');
  const ended = ev.status === 'ended';

  return (
    <div className="min-h-[100dvh] max-w-2xl mx-auto px-5 sm:px-8 pt-safe pb-safe flex flex-col gap-7">
      <div className="pt-6"><Logo size={24} /></div>
      <div className="flex flex-col gap-2">
        <span className="text-ink-3">Photographer upload for</span>
        <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em]">{ev.event_name}</h1>
        <span className="inline-flex items-center gap-2 self-start mt-2 min-h-8 px-3.5 rounded-full bg-peach text-ink-2 text-[13px] font-medium">
          <Lock size={14} aria-hidden="true" /> Goes straight to {ev.host_name || 'the host'}. Nobody else can see this page’s uploads.
        </span>
      </div>

      {ended ? (
        <p className="card p-6 text-ink-2">This event has ended, so new uploads are closed.</p>
      ) : (
        <>
          <Field label="Your name" hint="Shown to the host next to your photos" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="Selorm" />
          <button type="button" onClick={() => input.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); if (e.dataTransfer.files?.length) add(e.dataTransfer.files); }}
            className={`rounded-2xl border-2 border-dashed py-14 px-6 flex flex-col items-center gap-3 text-center transition ${drag ? 'border-teal bg-teal-soft scale-[1.01]' : 'border-edge bg-white hover:bg-peach/40'}`}>
            <CloudUpload size={34} className="text-teal" aria-hidden="true" />
            <span className="font-semibold text-lg">Drop photos here or choose files</span>
            <span className="text-sm text-ink-3">JPEG, PNG, HEIC up to 15 MB · videos up to 50 MB</span>
          </button>
          <input ref={input} type="file" multiple accept={ACCEPTED_UPLOADS} className="sr-only" onChange={(e) => { if (e.target.files?.length) add(e.target.files); e.target.value = ''; }} />
        </>
      )}

      {files.length > 0 && (
        <section className="flex flex-col gap-3 pb-8" aria-live="polite">
          <div className="flex justify-between text-sm">
            <span className="font-semibold">{active ? `Uploading ${done}/${files.length}` : `${plural(done, 'file')} uploaded`}</span>
            {!active && done > 0 && <span className="text-teal font-semibold inline-flex items-center gap-1"><Check size={15} /> Done</span>}
          </div>
          <ul className="flex flex-col gap-1.5">
            <AnimatePresence initial={false}>
              {files.slice().reverse().map((f) => (
                <motion.li key={f.id} layout initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} transition={spring.smooth}
                  className="card px-4 py-2.5 flex items-center gap-3 text-sm">
                  <span className="flex-1 truncate">{f.file.name}</span>
                  {f.state === 'sending' && (
                    <span className="w-24 h-1.5 rounded-full bg-peach overflow-hidden"><span className="block h-full bg-teal origin-left transition-transform" style={{ transform: `scaleX(${Math.max(0.05, f.progress)})` }} /></span>
                  )}
                  {f.state === 'queued' && <span className="text-ink-3">Waiting</span>}
                  {f.state === 'done' && <Check size={16} className="text-teal" aria-label="Uploaded" />}
                  {f.state === 'failed' && (
                    <span className="inline-flex items-center gap-2 text-coral-ink">
                      <X size={15} aria-hidden="true" /> {f.error}
                      {f.error !== 'Too large' && <button onClick={() => retry(f.id)} aria-label="Retry" className="w-8 h-8 rounded-full hover:bg-peach flex items-center justify-center"><RotateCcw size={14} /></button>}
                    </span>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}
    </div>
  );
}
