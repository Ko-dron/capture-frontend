import { useEffect, useState } from 'react';
import { Camera, Copy, RefreshCw, Trash2 } from 'lucide-react';
import Spinner from '../ui/Spinner';
import { events } from '../../services/ora';
import { useToast } from '../../context/ToastContext';
import { apiError } from '../../utils/format';

// Upload-only link for a hired photographer: no account, no access to anything else.
export default function PhotographerLink({ eventId }) {
  const { success, error } = useToast();
  const [link, setLink] = useState(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => { events.photographerLink(eventId).then(setLink).catch(() => setLink({ url: null })); }, [eventId]);

  const copy = async (url) => { try { await navigator.clipboard.writeText(url); success('Photographer link copied'); } catch { /* blocked */ } };
  const create = async (replace) => {
    if (replace && !window.confirm('Make a new link? The current one will stop working.')) return;
    setBusy(true);
    try { const l = await events.createPhotographerLink(eventId); setLink(l); copy(l.url); } catch (e) { error(apiError(e)); } finally { setBusy(false); }
  };
  const revoke = async () => {
    if (!window.confirm('Turn off the photographer link?')) return;
    try { await events.revokePhotographerLink(eventId); setLink({ url: null }); success('Photographer link turned off'); } catch (e) { error(apiError(e)); }
  };

  return (
    <section className="card p-6 flex flex-col gap-4">
      <div className="flex items-start gap-3">
        <span className="w-10 h-10 rounded-xl bg-peach text-teal flex items-center justify-center shrink-0"><Camera size={18} /></span>
        <div className="flex flex-col gap-1">
          <h2 className="font-sans text-lg font-semibold tracking-normal">Photographer link</h2>
          <p className="text-sm text-ink-2">An upload-only page for a hired photographer. Their photos skip the review queue and they can’t see anything else.</p>
        </div>
      </div>
      {link === undefined ? <Spinner size={20} /> : link.url ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-sm truncate flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-paper border border-line">{link.url.replace(/^https?:\/\//, '')}</span>
          <button className="btn-ghost btn-sm" onClick={() => copy(link.url)}><Copy size={15} /> Copy</button>
          <button className="btn-ghost btn-sm" onClick={() => create(true)} disabled={busy} aria-label="Replace link"><RefreshCw size={15} /></button>
          <button className="btn-ghost btn-sm" onClick={revoke} aria-label="Turn off link"><Trash2 size={15} /></button>
        </div>
      ) : (
        <button className="btn-teal self-start" onClick={() => create(false)} disabled={busy}>{busy ? <Spinner size={18} /> : 'Create photographer link'}</button>
      )}
    </section>
  );
}
