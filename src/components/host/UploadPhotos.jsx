import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import Modal from '../ui/Modal';
import Field from '../ui/Field';
import { media } from '../../services/ora';
import { useToast } from '../../context/ToastContext';
import { ACCEPTED_UPLOADS, MAX_PHOTO_SIZE, MAX_VIDEO_SIZE } from '../../utils/constants';
import { apiError, plural } from '../../utils/format';

// Host and photographer bulk upload. Files go up three at a time.
export default function UploadPhotos({ eventId, onDone, className = 'btn-ghost' }) {
  const input = useRef(null);
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState('host');
  const [photographer, setPhotographer] = useState('');
  const [progress, setProgress] = useState(null); // {done,total}
  const { success, error } = useToast();

  const run = async (files) => {
    const list = [...files].filter((f) => f.size <= (f.type.startsWith('video') ? MAX_VIDEO_SIZE : MAX_PHOTO_SIZE));
    const skipped = files.length - list.length;
    if (!list.length) { error('Those files are too large.'); return; }
    setProgress({ done: 0, total: list.length });
    let done = 0; let failed = 0;
    const queue = [...list];
    const worker = async () => {
      while (queue.length) {
        const f = queue.shift();
        try { await media.upload(eventId, f, { source, photographerName: source === 'photographer' ? photographer.trim() : undefined }); }
        catch (e) { failed++; if (failed === 1) error(apiError(e)); }
        done++;
        setProgress({ done, total: list.length });
      }
    };
    await Promise.all([worker(), worker(), worker()]);
    setProgress(null);
    setOpen(false);
    const ok = list.length - failed;
    if (ok) success(`${plural(ok, 'file')} added${skipped ? `, ${skipped} too large` : ''}`);
    onDone?.();
  };

  return (
    <>
      <button className={className} onClick={() => setOpen(true)}><Upload size={16} /> Upload</button>
      <Modal open={open} onClose={() => !progress && setOpen(false)} title="Upload photos">
        <div className="flex flex-col gap-5">
          <fieldset className="flex gap-2">
            <legend className="label mb-2">Who took them?</legend>
            {[['host', 'Me'], ['photographer', 'A photographer']].map(([v, l]) => (
              <label key={v} className={`chip h-10 px-4 cursor-pointer border transition ${source === v ? 'bg-teal text-white border-teal' : 'bg-white border-edge hover:bg-peach/60'}`}>
                <input type="radio" className="sr-only" name="source" checked={source === v} onChange={() => setSource(v)} />{l}
              </label>
            ))}
          </fieldset>
          {source === 'photographer' && (
            <Field label="Photographer’s name" value={photographer} onChange={(e) => setPhotographer(e.target.value)} placeholder="Selorm" />
          )}
          <p className="text-sm text-ink-2">Your uploads skip the review queue. Photos up to 15 MB, videos up to 50 MB.</p>
          <input ref={input} type="file" multiple accept={ACCEPTED_UPLOADS} className="sr-only" onChange={(e) => e.target.files?.length && run(e.target.files)} />
          {progress ? (
            <div className="flex flex-col gap-2" aria-live="polite">
              <div className="flex justify-between text-sm"><span className="font-semibold">Uploading</span><span className="font-mono text-ink-3">{progress.done}/{progress.total}</span></div>
              <div className="h-2 rounded-full bg-peach overflow-hidden">
                <div className="h-full bg-teal transition-[width] duration-300 ease-out" style={{ width: `${(progress.done / progress.total) * 100}%` }} />
              </div>
            </div>
          ) : (
            <button className="btn-primary btn-lg w-full" onClick={() => input.current?.click()}>Choose files</button>
          )}
        </div>
      </Modal>
    </>
  );
}
