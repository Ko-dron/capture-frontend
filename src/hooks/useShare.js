import { useEffect, useState } from 'react';
import { share } from '../services/ora';

export default function useShare(token) {
  const [gallery, setGallery] = useState(null);
  const [state, setState] = useState('loading');
  useEffect(() => {
    share.view(token)
      .then((g) => { setGallery(g); setState('ok'); document.title = `${g.event_name} · Ora`; })
      .catch((e) => setState([404, 410].includes(e?.response?.status) ? 'expired' : 'error'));
  }, [token]);
  return { gallery, state };
}
