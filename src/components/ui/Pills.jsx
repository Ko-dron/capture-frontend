import { Lock, Clock } from 'lucide-react';
import { daysUntil, hms } from '../../utils/format';

export function PrivacyPill({ children = 'Private · only the host sees uploads', tone = 'soft', className = '' }) {
  const styles = tone === 'solid' ? 'bg-teal text-white' : 'bg-peach text-ink-2';
  return (
    <span className={`inline-flex items-center gap-2 min-h-8 px-3.5 py-1 rounded-full text-[13px] font-medium ${styles} ${className}`}>
      <Lock size={14} strokeWidth={2.2} aria-hidden="true" />
      {children}
    </span>
  );
}

export function LivePill({ className = '' }) {
  return (
    <span className={`chip bg-ink text-white ${className}`}>
      <span className="w-[7px] h-[7px] rounded-full bg-coral animate-pulse-dot" aria-hidden="true" />
      Live
    </span>
  );
}

export function StatusChip({ status, startsAt }) {
  if (status === 'live') return <LivePill />;
  if (status === 'ended') return <span className="chip bg-white text-ink-2">Ended</span>;
  const days = startsAt ? daysUntil(startsAt) : null;
  return <span className="chip bg-white text-ink-2">{days && days > 0 ? `Starts in ${days} day${days === 1 ? '' : 's'}` : 'Draft'}</span>;
}

export function CountdownPill({ seconds, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-full border border-edge font-mono text-xs ${className}`}>
      <Clock size={13} aria-hidden="true" />
      <span aria-label="Time left">{hms(seconds)}</span>
    </span>
  );
}
