import { useEffect, useMemo, useState } from 'react';
import { getGuest } from '../services/guestSession';
import { createQueue } from '../services/uploadQueue';

// Guest session + upload queue for one event.
export default function useGuest(eventToken) {
  const [session] = useState(() => getGuest(eventToken));
  const queue = useMemo(() => (session ? createQueue(eventToken, () => session.guest_token) : null), [eventToken, session]);
  const [status, setStatus] = useState({ pending: 0, sending: false, progress: 0, offline: false, error: null, sent: 0 });

  useEffect(() => {
    if (!queue) return undefined;
    const off = queue.subscribe(setStatus);
    return () => { off(); queue.destroy(); };
  }, [queue]);

  return { session, queue, status };
}
