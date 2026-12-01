import { Link, useOutletContext } from 'react-router-dom';
import { Maximize2, MonitorPlay } from 'lucide-react';
import { PrivacyPill } from '../../components/ui/Pills';

export default function EventWall() {
  const { event } = useOutletContext();
  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div className="flex flex-col gap-2.5">
        <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em]">Live wall</h1>
        <p className="text-ink-2">A full-screen slideshow for a TV or projector. New approved photos slide in as they arrive, and the QR code invites more guests to join.</p>
      </div>
      <div className="rounded-2xl bg-night p-5 aspect-video flex gap-4 overflow-hidden" aria-hidden="true">
        <div className="flex-[2] rounded-xl overflow-hidden relative">
          {event.cover_urls[0] ? <img src={event.cover_urls[0]} alt="" className="absolute inset-0 w-full h-full object-cover animate-drift" /> : <div className="absolute inset-0 bg-night-2" />}
        </div>
        <div className="flex-1 flex flex-col justify-between text-night-text">
          <span className="font-display text-2xl font-bold leading-tight">{event.name}</span>
          <span className="font-mono text-xs text-night-muted">{event.stats.approved} photos</span>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Link to={`/events/${event.id}/wall/present`} className="btn-primary btn-lg"><MonitorPlay size={18} /> Open the wall</Link>
        <span className="text-sm text-ink-3 inline-flex items-center gap-1.5"><Maximize2 size={14} /> Then press F for full screen</span>
      </div>
      <PrivacyPill className="self-start">Only approved photos appear on the wall</PrivacyPill>
    </div>
  );
}
