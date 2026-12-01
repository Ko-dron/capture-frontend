import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Check, Download, EyeOff, Images, Sparkles, Trash2, Undo2, X } from 'lucide-react';
import UploadPhotos from '../../components/host/UploadPhotos';
import Thumb from '../../components/media/Thumb';
import Lightbox from '../../components/media/Lightbox';
import EmptyState from '../../components/ui/EmptyState';
import Spinner from '../../components/ui/Spinner';
import { events as eventsApi, media as mediaApi } from '../../services/ora';
import { useToast } from '../../context/ToastContext';
import { apiError, plural, timeAgo } from '../../utils/format';
import { spring } from '../../lib/motion';

const TABS = [
  { id: 'pending', label: 'To review', stat: 'pending' },
  { id: 'approved', label: 'Approved', stat: 'approved' },
  { id: 'hidden', label: 'Hidden', stat: 'hidden' },
];
const SOURCES = [['', 'All sources'], ['guest', 'Guests'], ['photographer', 'Photographer'], ['host', 'Host']];
const PER_PAGE = 40;

const FLAG_LABELS = { blurry: 'Blurry', too_dark: 'Too dark', too_bright: 'Too bright', obstructed: 'Blocked', accidental: 'Accidental', unsafe: 'Check this' };
const flagText = (m) => (m.ai?.flags || []).map((f) => FLAG_LABELS[f] || f).join(', ');

const who = (m) => m.guest?.name || (m.source === 'photographer' ? (m.photographer_name || 'Photographer') : 'You');

export default function EventPhotos() {
  const { event, refresh } = useOutletContext();
  const { success, error } = useToast();
  const [tab, setTab] = useState(event.stats.pending > 0 ? 'pending' : 'approved');
  const [source, setSource] = useState('');
  const [guestId, setGuestId] = useState('');
  const [flagged, setFlagged] = useState(false);
  const [guests, setGuests] = useState([]);
  const [items, setItems] = useState(null);
  const [page, setPage] = useState({ page: 1, total_pages: 1, total: 0 });
  const [selected, setSelected] = useState(() => new Set());
  const [open, setOpen] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [zipping, setZipping] = useState(false);

  useEffect(() => { eventsApi.guests(event.id).then(setGuests).catch(() => {}); }, [event.id]);

  const load = useCallback(async (p = 1) => {
    const params = { status: tab, page: p, per_page: PER_PAGE };
    if (source) params.source = source;
    if (guestId) params.guest_id = guestId;
    if (flagged) params.flagged = true;
    try {
      const r = await mediaApi.list(event.id, params);
      setItems((prev) => (p === 1 ? r.media : [...(prev || []), ...r.media]));
      setPage({ page: r.page, total_pages: r.total_pages, total: r.total });
    } catch (e) {
      error(apiError(e));
      setItems([]);
    }
  }, [event.id, tab, source, guestId, flagged, error]);

  useEffect(() => { setItems(null); setSelected(new Set()); load(1); }, [load]);

  const toggle = (id) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const selecting = selected.size > 0;

  const act = async (ids, action) => {
    if (!ids.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${plural(ids.length, 'item')} for good? This can’t be undone.`)) return;
    setBusy(true);
    try {
      await mediaApi.bulk(event.id, ids, action);
      setItems((list) => list.filter((m) => !ids.includes(m.id)));
      setSelected(new Set());
      const verb = { approve: 'approved', hide: 'hidden', delete: 'deleted', pending: 'moved back to review' }[action];
      success(`${plural(ids.length, 'item')} ${verb}`);
      refresh();
    } catch (e) {
      error(apiError(e));
    } finally {
      setBusy(false);
    }
  };

  const zip = async (ids) => {
    setZipping(true);
    try {
      const params = ids?.length ? { ids: ids.join(',') } : { status: 'approved' };
      await mediaApi.downloadZip(event.id, params, `${event.name.replace(/[^\w-]+/g, '-')}.zip`);
    } catch (e) {
      error(apiError(e, 'Couldn’t prepare the zip.'));
    } finally {
      setZipping(false);
    }
  };

  const ids = useMemo(() => [...selected], [selected]);
  const counts = event.stats;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em]">Photos</h1>
        <div className="flex flex-wrap gap-2.5">
          <UploadPhotos eventId={event.id} onDone={() => { refresh(); load(1); }} />
          <button className="btn-ghost" onClick={() => zip()} disabled={zipping || counts.approved === 0}>
            {zipping ? <Spinner size={16} /> : <Download size={16} />} Download zip
          </button>
        </div>
      </div>

      <LayoutGroup id="tabs">
        <div role="tablist" aria-label="Photo status" className="flex gap-1 border-b border-line overflow-x-auto no-scrollbar">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
              className={`relative h-11 px-4 whitespace-nowrap text-[15px] transition-colors ${tab === t.id ? 'font-semibold text-ink' : 'font-medium text-ink-3 hover:text-ink'}`}>
              {t.label} · <motion.span key={counts[t.stat]} initial={{ scale: 1.25 }} animate={{ scale: 1 }} transition={spring.snappy} className="inline-block">{counts[t.stat]}</motion.span>
              {tab === t.id && <motion.span layoutId="tab-line" className="absolute left-0 right-0 -bottom-px h-0.5 bg-ink" transition={spring.snappy} />}
            </button>
          ))}
        </div>
      </LayoutGroup>

      <div className="flex flex-wrap items-center gap-2">
        {SOURCES.map(([v, l]) => (
          <button key={l} onClick={() => setSource(v)} aria-pressed={source === v}
            className={`h-9 px-3.5 rounded-full text-[13px] border transition active:scale-[.97] ${source === v ? 'bg-ink border-ink text-white font-semibold' : 'bg-white border-edge text-ink font-medium hover:bg-peach/60'}`}>{l}</button>
        ))}
        {event.settings.ai_assist !== false && (
          <button onClick={() => setFlagged((f) => !f)} aria-pressed={flagged}
            className={`h-9 px-3.5 rounded-full text-[13px] border inline-flex items-center gap-1.5 transition active:scale-[.97] ${flagged ? 'bg-coral-soft border-coral-soft text-coral-ink font-semibold' : 'bg-white border-edge text-ink font-medium hover:bg-peach/60'}`}>
            <Sparkles size={14} aria-hidden="true" /> Flagged by AI
          </button>
        )}
        {guests.length > 0 && (
          <>
            <span className="w-px h-6 bg-line mx-1" aria-hidden="true" />
            <label className="inline-flex items-center gap-2 text-[13px] text-ink-2">Guest
              <select value={guestId} onChange={(e) => setGuestId(e.target.value)} className="h-9 px-2.5 rounded-xl border border-edge bg-white text-ink text-[13px] font-medium">
                <option value="">Everyone</option>
                {guests.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.uploads})</option>)}
              </select>
            </label>
          </>
        )}
        {items?.length > 0 && (
          <button className="ml-auto text-[13px] font-semibold text-teal hover:underline" onClick={() => setSelected(selecting ? new Set() : new Set(items.map((m) => m.id)))}>
            {selecting ? 'Clear selection' : 'Select all'}
          </button>
        )}
      </div>

      <AnimatePresence>
        {selecting && (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8, transition: { duration: 0.15 } }} transition={spring.smooth}
            className="sticky top-20 z-20 flex flex-wrap items-center justify-between gap-3 pl-5 pr-2.5 py-2.5 rounded-2xl bg-teal text-white shadow-pop">
            <span className="text-sm font-semibold">{selected.size} selected</span>
            <div className="flex flex-wrap gap-2">
              {tab !== 'approved' && <button disabled={busy} onClick={() => act(ids, 'approve')} className="btn btn-sm h-10 bg-white text-teal-dark"><Check size={16} /> Approve</button>}
              {tab !== 'pending' && <button disabled={busy} onClick={() => act(ids, 'pending')} className="btn btn-sm h-10 border border-white/40 text-white"><Undo2 size={16} /> To review</button>}
              {tab !== 'hidden' && <button disabled={busy} onClick={() => act(ids, 'hide')} className="btn btn-sm h-10 border border-white/40 text-white"><EyeOff size={16} /> Hide</button>}
              <button disabled={zipping} onClick={() => zip(ids)} className="btn btn-sm h-10 border border-white/40 text-white"><Download size={16} /> Download</button>
              <button disabled={busy} onClick={() => act(ids, 'delete')} className="btn btn-sm h-10 border border-white/40 text-white" aria-label="Delete selected"><Trash2 size={16} /></button>
              <button onClick={() => setSelected(new Set())} className="btn btn-sm h-10 w-10 px-0 text-white" aria-label="Clear selection"><X size={18} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {items === null && (
        <div className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(150px,1fr))]" aria-hidden="true">
          {Array.from({ length: 12 }, (_, i) => <div key={i} className="aspect-square rounded-xl skeleton" />)}
        </div>
      )}

      {items?.length === 0 && (
        <EmptyState icon={Images} title={tab === 'pending' ? 'All caught up' : tab === 'hidden' ? 'Nothing hidden' : 'No approved photos yet'}>
          {tab === 'pending' ? 'New guest photos will wait here until you approve them.' : tab === 'hidden' ? 'Photos you hide stay out of shares and the live wall.' : 'Approve photos from the review queue, or upload your own.'}
        </EmptyState>
      )}

      {items?.length > 0 && (
        <LayoutGroup id="grid">
          <ul className="grid gap-2.5 grid-cols-[repeat(auto-fill,minmax(150px,1fr))]">
            <AnimatePresence mode="popLayout" initial={false}>
              {items.map((m, i) => {
                const on = selected.has(m.id);
                return (
                  <motion.li key={m.id} layout
                    initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6, y: -40, transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] } }}
                    transition={spring.smooth} className="group flex flex-col gap-1.5">
                    <div className="relative">
                      <motion.button layoutId={`m-${m.id}`} transition={spring.photo}
                        onClick={() => (selecting ? toggle(m.id) : setOpen(i))}
                        aria-label={`${selecting ? (on ? 'Unselect' : 'Select') : 'Open'} ${m.media_type} from ${who(m)}`}
                        className={`block w-full rounded-xl overflow-hidden transition-[box-shadow,transform] duration-200 ${on ? 'ring-[3px] ring-teal ring-offset-2 ring-offset-paper scale-[.96]' : 'hover:shadow-lift'}`}>
                        <Thumb item={m} className="aspect-square" />
                      </motion.button>
                      <button onClick={() => toggle(m.id)} aria-label={on ? 'Unselect' : 'Select'} aria-pressed={on}
                        className={`absolute top-2 left-2 w-7 h-7 rounded-full flex items-center justify-center transition ${on ? 'bg-teal text-white' : 'border-2 border-white bg-black/20 text-transparent opacity-100 sm:opacity-0 group-hover:opacity-100 focus-visible:opacity-100'}`}>
                        <Check size={15} strokeWidth={3} />
                      </button>
                      {m.ai?.flags?.length > 0 && (
                        <span title={flagText(m)} className="absolute top-2 right-2 inline-flex items-center gap-1 max-w-[70%] px-2 py-0.5 rounded-full bg-coral-soft text-coral-ink text-[11px] font-semibold">
                          <Sparkles size={11} aria-hidden="true" /><span className="truncate">{flagText(m)}</span>
                        </span>
                      )}
                      {!selecting && tab === 'pending' && (
                        <div className="absolute bottom-2 left-2 right-2 flex gap-1.5 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => act([m.id], 'approve')} className="flex-1 h-9 rounded-full bg-white/95 text-teal-dark text-[13px] font-semibold flex items-center justify-center gap-1 active:scale-95 transition"><Check size={14} /> Approve</button>
                          <button onClick={() => act([m.id], 'hide')} aria-label="Hide" className="w-9 h-9 rounded-full bg-white/95 text-ink flex items-center justify-center active:scale-95 transition"><EyeOff size={15} /></button>
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-ink-2 flex justify-between gap-2"><span className="truncate">{who(m)}</span><span className="text-ink-3 shrink-0">{timeAgo(m.uploaded_at)}</span></span>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
          {page.page < page.total_pages && (
            <button className="btn-ghost self-center" onClick={() => load(page.page + 1)}>Load more</button>
          )}
          <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} allowDownload
            caption={(m) => `${who(m)} · ${timeAgo(m.uploaded_at)}`} />
        </LayoutGroup>
      )}
    </div>
  );
}
