import { useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, MonitorPlay } from 'lucide-react';
import GuestQR from '../../components/host/GuestQR';
import UploadPhotos from '../../components/host/UploadPhotos';
import Thumb from '../../components/media/Thumb';
import { events as eventsApi, media as mediaApi } from '../../services/ora';
import { timeAgo } from '../../utils/format';
import { ease } from '../../lib/motion';

function Stat({ value, label, accent }) {
  return (
    <div className="flex flex-col gap-1">
      <span className={`font-display font-bold text-4xl ${accent ? 'text-coral-ink' : ''}`}>{value.toLocaleString()}</span>
      <span className="text-sm text-ink-3">{label}</span>
    </div>
  );
}

const activityText = (a) => ({
  guest_upload: <><strong>{a.actor}</strong> added {a.count} photo{a.count === 1 ? '' : 's'}</>,
  bulk_upload: <><strong>{a.actor}</strong> uploaded {a.count} photos</>,
  share_opened: <>Share link opened {a.count} times</>,
}[a.kind] || a.kind);

export default function EventOverview() {
  const { event, refresh } = useOutletContext();
  const [pending, setPending] = useState(null);
  const [activity, setActivity] = useState([]);
  const s = event.stats;
  const st = event.settings;

  useEffect(() => {
    mediaApi.list(event.id, { status: 'pending', per_page: 8 }).then((r) => setPending(r.media)).catch(() => setPending([]));
    eventsApi.activity(event.id).then(setActivity).catch(() => {});
  }, [event.id]);

  const privacy = [
    'Private',
    st.require_approval ? 'approval on' : 'approval off',
    st.disposable_mode ? `disposable, ${st.shot_limit ?? '∞'} shots` : null,
    'guests see only their own photos',
  ].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2.5">
          <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em]">{event.name}</h1>
          <span className="inline-flex items-center gap-2 self-start min-h-[30px] px-3 py-1 rounded-full bg-peach text-ink-2 text-[13px] font-medium">
            <Lock size={14} aria-hidden="true" /> {privacy}
          </span>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <UploadPhotos eventId={event.id} onDone={refresh} />
          <Link to="wall" className="btn-primary"><MonitorPlay size={17} /> Start live wall</Link>
        </div>
      </div>

      <div className="grid gap-5 grid-cols-[repeat(auto-fit,minmax(300px,1fr))]">
        <GuestQR event={event} />
        <section className="card p-6 grid grid-cols-2 gap-5" aria-label="Event numbers">
          <Stat value={s.photos} label="photos" />
          <Stat value={s.videos} label="videos" />
          <Stat value={s.guests} label="guests joined" />
          <Stat value={s.pending} label="waiting for review" accent={s.pending > 0} />
        </section>
      </div>

      {(pending === null || pending.length > 0) && (
        <section className="card p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-sans text-lg font-semibold tracking-normal">Waiting for your review</h2>
            <Link to="photos" className="text-sm font-semibold text-teal hover:underline">Review all {s.pending}</Link>
          </div>
          <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(104px,1fr))]">
            {(pending || Array.from({ length: 6 }, (_, i) => ({ id: `sk${i}` }))).slice(0, 8).map((m, i) => (
              <motion.div key={m.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1, transition: { delay: i * 0.05, duration: 0.3, ease: ease.out } }}>
                {m.url ? (
                  <Link to="photos" aria-label={`Review photo from ${m.guest?.name || 'a guest'}`} className="block rounded-xl overflow-hidden lift">
                    <Thumb item={m} className="aspect-square" />
                  </Link>
                ) : <div className="aspect-square rounded-xl skeleton" />}
              </motion.div>
            ))}
          </div>
        </section>
      )}

      {activity.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="font-sans text-lg font-semibold tracking-normal">Recent activity</h2>
          <ul className="border-t border-line text-sm">
            {activity.map((a, i) => (
              <li key={i} className="flex justify-between gap-3 py-3 border-b border-line">
                <span>{activityText(a)}</span>
                <span className="text-ink-3 shrink-0">{timeAgo(a.at)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
