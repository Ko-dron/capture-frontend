export function plural(n, one, many = `${one}s`) {
  return `${n.toLocaleString()} ${n === 1 ? one : many}`;
}

export function formatDate(iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString(undefined, opts);
}

export function formatTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

export function timeAgo(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return formatDate(iso);
}

export function hms(totalSeconds) {
  const t = Math.max(0, Math.floor(totalSeconds));
  const h = String(Math.floor(t / 3600)).padStart(2, '0');
  const m = String(Math.floor((t % 3600) / 60)).padStart(2, '0');
  const s = String(t % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function daysUntil(iso) {
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

const PLAN_LIMITS = {
  events: 'You’ve reached the number of events on your plan.',
  media: 'This event has reached the photo limit on your plan.',
  photographer_link: 'Photographer links aren’t included in your plan.',
  face_search: 'Find my photos isn’t included in your plan.',
  share_link_hours: 'Your plan doesn’t allow links that last this long. Pick a shorter time.',
};

const CODES = {
  consent_required: 'Please tick the box to agree before searching.',
  face_search_not_available: 'Find my photos isn’t available yet.',
  face_search_off: 'The host has turned off Find my photos for this event.',
  no_face_found: 'We couldn’t see a face in that selfie. Try again facing the camera in good light.',
  face_service_unavailable: 'Face search is busy right now. Try again in a minute.',
  event_ended: 'This event has ended, so new photos can’t be added.',
  invalid_guest_token: 'Please join the event again.',
  guest_token_required: 'Please join the event again.',
  shot_limit: 'You’ve used all your shots for this event.',
};

export function apiError(err, fallback = 'Something went wrong. Please try again.') {
  const d = err?.response?.data?.detail;
  if (typeof d === 'string' && d.startsWith('plan_limit:')) return PLAN_LIMITS[d.slice(11)] || 'That’s beyond what your plan includes.';
  if (typeof d === 'string' && CODES[d]) return CODES[d];
  if (err?.response?.status === 429) return 'Lots happening at once. Wait a few seconds and try again.';
  if (typeof d === 'string') return d;
  if (Array.isArray(d) && d[0]?.msg) return d[0].msg.replace(/^Value error, /, '');
  if (!err?.response) return 'Can’t reach Ora right now. Check your connection.';
  return fallback;
}
