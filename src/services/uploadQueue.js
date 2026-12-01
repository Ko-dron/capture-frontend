// Offline-safe upload queue for guests. Every shot is written to IndexedDB
// first, then sent with a client_id so a retry never creates a duplicate.
// If the page closes or the signal drops, the queue resumes on next visit.
import { guest } from './ora';
import { apiError } from '../utils/format';

const DB = 'ora-uploads';
const STORE = 'queue';

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'client_id' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
  });
}

const memory = new Map(); // fallback when IndexedDB is unavailable (private mode)

async function put(item) {
  try { await tx('readwrite', (s) => s.put(item)); } catch { memory.set(item.client_id, item); }
}
async function del(id) {
  try { await tx('readwrite', (s) => s.delete(id)); } catch { /* ignore */ }
  memory.delete(id);
}
async function all(eventToken) {
  let items = [];
  try { items = await tx('readonly', (s) => s.getAll()); } catch { /* ignore */ }
  items = [...items, ...memory.values()];
  return items.filter((i) => i.event_token === eventToken).sort((a, b) => a.created - b.created);
}

const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

export function createQueue(eventToken, getGuestToken) {
  const listeners = new Set();
  let state = { pending: 0, sending: false, progress: 0, offline: !navigator.onLine, error: null, shotsLeft: undefined, sent: 0, lastStatus: null };
  let running = false;

  const emit = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l(state)); };

  async function refreshCount() {
    const items = await all(eventToken);
    emit({ pending: items.length });
    return items;
  }

  async function run() {
    if (running) return;
    running = true;
    try {
      let items = await refreshCount();
      while (items.length && navigator.onLine) {
        const item = items[0];
        emit({ sending: true, progress: 0, error: null });
        try {
          const file = new File([item.blob], item.name, { type: item.blob.type });
          const res = await guest.upload(eventToken, getGuestToken(), file, {
            clientId: item.client_id, origin: item.origin,
            onProgress: (p) => emit({ progress: p }),
          });
          await del(item.client_id);
          emit({ sent: state.sent + 1, shotsLeft: res.shots_left, lastStatus: res.status });
        } catch (e) {
          const status = e?.response?.status;
          if (status === 409) { await del(item.client_id); emit({ error: 'shot_limit', shotsLeft: 0 }); }
          else if (status === 401) { emit({ error: 'rejoin', sending: false }); break; } // keep the shots; they send after rejoining
          else if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
            await del(item.client_id); emit({ error: apiError(e, 'That file couldn’t be uploaded.') });
          } else {
            emit({ error: 'retry', sending: false });
            break; // network trouble: keep it queued and try again later
          }
        }
        items = await refreshCount();
      }
    } finally {
      running = false;
      emit({ sending: false, progress: 0, offline: !navigator.onLine });
    }
  }

  const online = () => { emit({ offline: false }); run(); };
  const offline = () => emit({ offline: true });
  window.addEventListener('online', online);
  window.addEventListener('offline', offline);
  const retry = setInterval(() => { if (state.pending && !running) run(); }, 15000);
  run();

  return {
    subscribe(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); },
    async add(blob, { origin = 'camera', name } = {}) {
      const ext = blob.type.includes('video') ? 'webm' : blob.type.includes('png') ? 'png' : 'jpg';
      await put({ client_id: uuid(), event_token: eventToken, blob, origin, name: name || `ora-${Date.now()}.${ext}`, created: Date.now() });
      await refreshCount();
      run();
    },
    destroy() {
      window.removeEventListener('online', online);
      window.removeEventListener('offline', offline);
      clearInterval(retry);
      listeners.clear();
    },
  };
}
