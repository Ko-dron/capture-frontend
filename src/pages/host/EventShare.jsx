import { useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Eye, Link2, Plus, Trash2 } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState';
import PhotographerLink from '../../components/host/PhotographerLink';
import Spinner from '../../components/ui/Spinner';
import { CountdownPill, PrivacyPill } from '../../components/ui/Pills';
import useCountdown from '../../hooks/useCountdown';
import { share } from '../../services/ora';
import { useToast } from '../../context/ToastContext';
import { apiError, formatDate, formatTime } from '../../utils/format';
import { spring } from '../../lib/motion';

const DURATIONS = [[1, '1 hour'], [24, '24 hours'], [72, '3 days'], [168, '7 days']];

function LinkRow({ link, onRevoke }) {
  const left = useCountdown(link.expires_at);
  const live = link.is_active && !link.is_expired && left > 0;
  const { success } = useToast();
  const copy = async () => { try { await navigator.clipboard.writeText(link.url); success('Link copied'); } catch { /* blocked */ } };
  return (
    <motion.li layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={spring.smooth}
      className={`card p-4 sm:p-5 flex flex-wrap items-center gap-4 ${live ? '' : 'opacity-60'}`}>
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center ${live ? 'bg-teal-soft text-teal-dark' : 'bg-peach text-ink-3'}`}><Link2 size={18} /></span>
      <div className="flex-1 min-w-[200px] flex flex-col gap-1">
        <span className="font-mono text-sm truncate">{link.url.replace(/^https?:\/\//, '')}</span>
        <span className="text-[13px] text-ink-3 flex flex-wrap gap-x-3">
          <span className="inline-flex items-center gap-1"><Eye size={13} /> {link.view_count} views</span>
          <span>{link.allow_downloads ? 'Downloads on' : 'View-only'}</span>
          <span>{live ? `Ends ${formatDate(link.expires_at)} ${formatTime(link.expires_at)}` : link.is_active ? 'Expired' : 'Turned off'}</span>
        </span>
      </div>
      {live && <CountdownPill seconds={left} />}
      {live && (
        <div className="flex gap-2">
          <button onClick={copy} className="btn-ghost btn-sm"><Copy size={15} /> Copy</button>
          <button onClick={() => onRevoke(link)} className="btn-ghost btn-sm" aria-label="Turn off link"><Trash2 size={15} /></button>
        </div>
      )}
    </motion.li>
  );
}

export default function EventShare() {
  const { event } = useOutletContext();
  const { success, error } = useToast();
  const [links, setLinks] = useState(null);
  const [hours, setHours] = useState(24);
  const [downloads, setDownloads] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { share.list(event.id).then(setLinks).catch(() => setLinks([])); }, [event.id]);

  const create = async () => {
    setBusy(true);
    try {
      const l = await share.create(event.id, { hours, allow_downloads: downloads });
      setLinks((x) => [l, ...(x || [])]);
      try { await navigator.clipboard.writeText(l.url); success('Link created and copied'); } catch { success('Link created'); }
    } catch (e) { error(apiError(e)); } finally { setBusy(false); }
  };

  const revoke = async (link) => {
    if (!window.confirm('Turn off this link? Anyone who has it will lose access.')) return;
    try {
      await share.revoke(link.id);
      setLinks((x) => x.map((l) => (l.id === link.id ? { ...l, is_active: false } : l)));
      success('Link turned off');
    } catch (e) { error(apiError(e)); }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2.5">
        <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em]">Share</h1>
        <p className="text-ink-2 max-w-xl">Send guests a link to the approved photos. Links always expire, and people can’t browse anything you haven’t approved.</p>
      </div>

      <section className="card p-6 flex flex-col gap-5">
        <h2 className="font-sans text-lg font-semibold tracking-normal">New link</h2>
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2">Expires after</legend>
          <div className="flex flex-wrap gap-2">
            {DURATIONS.map(([h, l]) => (
              <label key={h} className={`chip h-10 px-4 cursor-pointer border transition ${hours === h ? 'bg-teal text-white border-teal' : 'bg-white border-edge hover:bg-peach/60'}`}>
                <input type="radio" name="hours" className="sr-only" checked={hours === h} onChange={() => setHours(h)} />{l}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="flex items-start gap-3 cursor-pointer">
          <input type="checkbox" checked={downloads} onChange={(e) => setDownloads(e.target.checked)} className="mt-1 w-5 h-5 accent-teal" />
          <span className="flex flex-col"><span className="font-semibold">Allow downloads</span><span className="text-sm text-ink-3">Off by default. With it off, the link is view-only.</span></span>
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary" onClick={create} disabled={busy || event.stats.approved === 0}>
            {busy ? <Spinner size={18} /> : <Plus size={17} />} Create link
          </button>
          {event.stats.approved === 0 && <span className="text-sm text-ink-3">Approve some photos first.</span>}
        </div>
      </section>

      <PrivacyPill className="self-start">Shared pages show approved photos only and report screenshots to you</PrivacyPill>

      {links === null ? <Spinner className="self-center" /> : links.length === 0 ? (
        <EmptyState icon={Link2} title="No links yet">Create one above when you’re ready to share.</EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          <AnimatePresence initial={false}>{links.map((l) => <LinkRow key={l.id} link={l} onRevoke={revoke} />)}</AnimatePresence>
        </ul>
      )}

      <PhotographerLink eventId={event.id} />
    </div>
  );
}
