import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarDays, Plus } from 'lucide-react';
import TopBar from '../../components/layout/TopBar';
import NewEventModal from '../../components/host/NewEventModal';
import EmptyState from '../../components/ui/EmptyState';
import { StatusChip } from '../../components/ui/Pills';
import { events as eventsApi } from '../../services/ora';
import { EVENT_TYPES } from '../../utils/constants';
import { formatDate, plural } from '../../utils/format';
import { ease } from '../../lib/motion';

const typeLabel = (v) => EVENT_TYPES.find((t) => t.value === v)?.label || 'Event';

function Cover({ urls }) {
  if (!urls?.length) {
    return (
      <div className="h-full bg-peach flex items-center justify-center text-ink-3">
        <CalendarDays size={34} strokeWidth={1.6} aria-hidden="true" />
      </div>
    );
  }
  const [a, b, c] = urls;
  return (
    <div className="h-full grid grid-cols-[2fr_1fr] grid-rows-2 gap-[3px]">
      <img src={a} alt="" className="row-span-2 w-full h-full object-cover" loading="lazy" />
      {b ? <img src={b} alt="" className="w-full h-full object-cover" loading="lazy" /> : <div className="bg-peach" />}
      {c ? <img src={c} alt="" className="w-full h-full object-cover" loading="lazy" /> : <div className="bg-peach" />}
    </div>
  );
}

function EventCard({ ev, i }) {
  const s = ev.stats;
  return (
    <motion.li initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i * 0.07, 0.6), duration: 0.42, ease: ease.out } }}>
      <Link to={`/events/${ev.id}`} className="card lift flex flex-col overflow-hidden h-full">
        <div className="relative h-44">
          <Cover urls={ev.cover_urls} />
          <div className="absolute top-3 left-3"><StatusChip status={ev.status} startsAt={ev.starts_at} /></div>
        </div>
        <div className="p-5 flex flex-col gap-1.5">
          <h2 className="text-[22px] font-bold leading-tight">{ev.name}</h2>
          <p className="text-sm text-ink-3">{[formatDate(ev.starts_at), typeLabel(ev.event_type)].filter(Boolean).join(' · ')}</p>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-[13px] text-ink-2">
            {s.photos + s.videos > 0
              ? <span>{plural(s.photos, 'photo')} · {plural(s.guests, 'guest')}</span>
              : <span>{ev.settings.disposable_mode ? 'QR ready · disposable mode on' : 'QR ready · no photos yet'}</span>}
            {s.pending > 0 && <span className="chip h-6 text-xs bg-coral-soft text-coral-ink">{s.pending} to review</span>}
          </div>
        </div>
      </Link>
    </motion.li>
  );
}

export default function Events() {
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState(null);
  const [failed, setFailed] = useState(false);
  const creating = params.get('new') === '1';
  const setCreating = (v) => setParams(v ? { new: '1' } : {}, { replace: true });

  useEffect(() => {
    document.title = 'Your events · Ora';
    eventsApi.list().then(setList).catch(() => setFailed(true));
  }, []);

  const live = list?.filter((e) => e.status === 'live').length || 0;

  return (
    <div className="min-h-screen">
      <TopBar />
      <main className="max-w-[1160px] mx-auto px-4 sm:px-8 py-10 sm:py-12 flex flex-col gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[44px] leading-none font-bold tracking-[-0.03em]">Your events</h1>
            {list && <p className="text-ink-3">{plural(list.length, 'event')}{live ? ` · ${live} live now` : ''}</p>}
          </div>
          <button className="btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> New event</button>
        </div>

        {failed && <EmptyState title="Couldn’t load your events">Check your connection and refresh the page.</EmptyState>}

        {!list && !failed && (
          <ul className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]" aria-hidden="true">
            {[0, 1, 2].map((i) => <li key={i} className="h-[300px] rounded-2xl skeleton" />)}
          </ul>
        )}

        {list && list.length === 0 && (
          <EmptyState icon={CalendarDays} title="Create your first event"
            action={<button className="btn-primary btn-lg" onClick={() => setCreating(true)}><Plus size={18} /> New event</button>}>
            You’ll get a QR code for guests right away. Photos stay private until you choose to share them.
          </EmptyState>
        )}

        {list && list.length > 0 && (
          <ul className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(260px,1fr))]">
            {list.map((ev, i) => <EventCard key={ev.id} ev={ev} i={i} />)}
            <li>
              <button onClick={() => setCreating(true)}
                className="w-full h-full min-h-[300px] rounded-2xl border-[1.5px] border-dashed border-edge text-ink-2 font-semibold flex flex-col items-center justify-center gap-2 hover:bg-peach/50 hover:text-ink transition active:scale-[.99]">
                <Plus size={28} /> Create an event
              </button>
            </li>
          </ul>
        )}
      </main>
      <NewEventModal open={creating} onClose={() => setCreating(false)} />
    </div>
  );
}
