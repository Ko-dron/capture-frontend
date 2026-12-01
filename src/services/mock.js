// In-memory implementation of the Ora API v2 contract, used when VITE_MOCK=1.
// It lets the whole app run with no backend (demos, design review, screenshots).

const PALETTES = [
  ['#E9B98F', '#9C5B3B'], ['#C9D3C0', '#5E7058'], ['#F1D7B6', '#C27B54'], ['#8E9BB0', '#2E3747'],
  ['#E4C9C2', '#8F5E5A'], ['#DCCB9A', '#7B6A3B'], ['#B9C8CF', '#506A74'], ['#5A4C44', '#171310'],
];

function photo(i, w = 900, h = 1200) {
  const [a, b] = PALETTES[i % PALETTES.length];
  const cx = 30 + ((i * 37) % 40);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2=".6" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="l" cx="${cx}%" cy="30%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#l)"/><circle cx="${w * 0.5}" cy="${h * 0.48}" r="${w * 0.13}" fill="${b}" opacity=".35"/><rect x="${w * 0.3}" y="${h * 0.62}" width="${w * 0.4}" height="${h * 0.5}" rx="${w * 0.2}" fill="${b}" opacity=".35"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
const now = Date.now();
const iso = (ms) => new Date(ms).toISOString();

const db = { events: [], media: [], guests: [], links: [], guestTokens: {} };
const signedIn = () => { try { return sessionStorage.getItem('ora-mock-auth') === '1'; } catch { return false; } };
const setSignedIn = (v) => { try { sessionStorage.setItem('ora-mock-auth', v ? '1' : '0'); } catch { /* ignore */ } };

function seed() {
  const defs = [
    { name: "Ama's 30th", event_type: 'birthday', starts_at: iso(now - 2 * 864e5), status: 'live', n: 64, pending: 12, hidden: 3 },
    { name: "Kofi & Esi's wedding", event_type: 'wedding', starts_at: iso(now - 16 * 864e5), status: 'ended', n: 48, pending: 0, hidden: 4 },
    { name: 'Studio end-of-year', event_type: 'corporate', starts_at: iso(now + 12 * 864e5), status: 'draft', n: 0, pending: 0, hidden: 0, disposable: true },
  ];
  const names = ['Yaw', 'Efua', 'Kwame', 'Adjoa', 'Nana', 'Kojo', 'Abena', 'Selase'];
  defs.forEach((d, ei) => {
    const ev = {
      id: uid(), name: d.name, event_type: d.event_type, event_token: `demo${ei}${Math.random().toString(36).slice(2, 8)}`,
      starts_at: d.starts_at, ends_at: null, status: d.status, created_at: iso(now - (20 - ei) * 864e5),
      photographer_token: null, settings: { require_approval: true, ai_assist: true, face_search: ei === 0, disposable_mode: !!d.disposable, shot_limit: d.disposable ? 24 : null, reveal_at: d.disposable ? iso(now + 13 * 864e5) : null },
    };
    db.events.push(ev);
    const guests = names.slice(0, d.n ? 8 : 0).map((name) => ({ id: uid(), event_id: ev.id, name }));
    db.guests.push(...guests);
    for (let i = 0; i < d.n; i++) {
      const g = guests[i % guests.length];
      const source = i % 11 === 5 ? 'photographer' : i % 17 === 9 ? 'host' : 'guest';
      const status = i < d.pending ? 'pending' : i < d.pending + d.hidden ? 'hidden' : 'approved';
      db.media.push({
        id: uid(), event_id: ev.id, media_type: i % 13 === 4 ? 'video' : 'photo',
        url: photo(i + ei * 3), thumbnail_url: photo(i + ei * 3, 450, 600), status, source,
        guest: source === 'guest' ? { id: g.id, name: g.name } : null,
        photographer_name: source === 'photographer' ? 'Selorm' : null,
        width: 900, height: 1200, duration: i % 13 === 4 ? 12 : null,
        uploaded_at: iso(now - i * 7 * 60e3 - ei * 864e5),
        ai: { checked: true, quality_score: i % 6 === 2 ? 0.3 : 0.85, flags: i % 6 === 2 ? ['blurry'] : i % 9 === 7 ? ['too_dark'] : [], tags: [], caption: null },
      });
    }
  });
  const ama = db.events[0];
  db.links.push({ id: uid(), event_id: ama.id, token: 'demo-share', url: `${location.origin}/share/demo-share`, expires_at: iso(now + 18 * 3600e3), is_active: true, is_expired: false, view_count: 14, allow_downloads: true, created_at: iso(now - 6 * 3600e3) });
}
seed();

function stats(evId) {
  const m = db.media.filter((x) => x.event_id === evId);
  return {
    photos: m.filter((x) => x.media_type === 'photo').length,
    videos: m.filter((x) => x.media_type === 'video').length,
    guests: db.guests.filter((g) => g.event_id === evId).length,
    pending: m.filter((x) => x.status === 'pending').length,
    approved: m.filter((x) => x.status === 'approved').length,
    hidden: m.filter((x) => x.status === 'hidden').length,
  };
}
function eventOut(ev) {
  const covers = db.media.filter((x) => x.event_id === ev.id && x.status === 'approved').slice(0, 3).map((x) => x.thumbnail_url);
  return { ...ev, stats: stats(ev.id), cover_urls: covers };
}
const mediaOut = ({ event_id: _e, ...m }) => m;

class MockError extends Error {
  constructor(status, detail, config) {
    super(detail);
    this.response = { status, data: { detail }, config };
    this.config = config;
  }
}

function fileFrom(config) {
  const fd = config.data;
  return fd instanceof FormData ? fd : null;
}

const routes = [
  ['post', /^\/auth\/(login|register)$/, () => { setSignedIn(true); return { access_token: 'mock-token', token_type: 'bearer' }; }],
  ['post', /^\/auth\/refresh$/, (c) => { if (!signedIn()) throw new MockError(401, 'Not signed in', c); return { access_token: 'mock-token', token_type: 'bearer' }; }],
  ['post', /^\/auth\/logout$/, () => { setSignedIn(false); return {}; }],
  ['get', /^\/auth\/me$/, () => ({ id: 'u1', username: 'ama_host', created_at: iso(now - 30 * 864e5) })],

  ['get', /^\/events$/, () => db.events.map(eventOut)],
  ['post', /^\/events$/, (c, _m, body) => {
    const ev = { id: uid(), name: body.name, event_type: body.event_type || 'other', event_token: Math.random().toString(36).slice(2, 10), starts_at: body.starts_at || null, ends_at: null, status: 'live', created_at: iso(Date.now()), settings: { require_approval: true, disposable_mode: false, shot_limit: null, reveal_at: null } };
    db.events.unshift(ev);
    return eventOut(ev);
  }],
  ['get', /^\/events\/([^/]+)$/, (c, [id]) => eventOut(findEvent(id, c))],
  ['patch', /^\/events\/([^/]+)$/, (c, [id], body) => {
    const ev = findEvent(id, c);
    Object.assign(ev, { ...body, settings: { ...ev.settings, ...(body.settings || {}) } });
    return eventOut(ev);
  }],
  ['delete', /^\/events\/([^/]+)$/, (c, [id]) => { db.events = db.events.filter((e) => e.id !== id); return null; }],
  ['get', /^\/events\/([^/]+)\/activity$/, (c, [id]) => {
    findEvent(id, c);
    return [
      { kind: 'guest_upload', actor: 'Yaw', count: 6, at: iso(Date.now() - 2 * 60e3) },
      { kind: 'bulk_upload', actor: 'Selorm (photographer)', count: 48, at: iso(Date.now() - 3600e3) },
      { kind: 'share_opened', actor: null, count: 14, at: iso(Date.now() - 5 * 3600e3) },
    ];
  }],
  ['get', /^\/events\/([^/]+)\/guests$/, (c, [id]) => db.guests.filter((g) => g.event_id === id).map((g) => ({ ...g, uploads: db.media.filter((m) => m.guest?.id === g.id).length }))],
  ['get', /^\/events\/([^/]+)\/media$/, (c, [id]) => {
    const p = c.params || {};
    let list = db.media.filter((m) => m.event_id === id);
    if (p.status) list = list.filter((m) => m.status === p.status);
    if (p.source) list = list.filter((m) => m.source === p.source);
    if (p.guest_id) list = list.filter((m) => m.guest?.id === p.guest_id);
    if (p.media_type) list = list.filter((m) => m.media_type === p.media_type);
    if (p.flagged) list = list.filter((m) => m.ai?.flags?.length);
    const per = Number(p.per_page || 40); const page = Number(p.page || 1);
    return { media: list.slice((page - 1) * per, page * per).map(mediaOut), total: list.length, page, per_page: per, total_pages: Math.max(1, Math.ceil(list.length / per)) };
  }],
  ['post', /^\/events\/([^/]+)\/media\/bulk$/, (c, _match, body) => {
    let n = 0;
    if (body.action === 'delete') { const before = db.media.length; db.media = db.media.filter((m) => !body.ids.includes(m.id)); n = before - db.media.length; }
    else db.media.forEach((m) => { if (body.ids.includes(m.id)) { m.status = { approve: 'approved', hide: 'hidden', pending: 'pending' }[body.action]; n++; } });
    return { updated: n };
  }],
  ['post', /^\/events\/([^/]+)\/media\/upload$/, async (c, [id]) => {
    const fd = fileFrom(c); const file = fd?.get('file');
    const url = file ? await toDataUrl(file) : photo(db.media.length);
    const m = { id: uid(), event_id: id, media_type: file?.type?.startsWith('video') ? 'video' : 'photo', url, thumbnail_url: url, status: 'approved', source: fd?.get('source') || 'host', guest: null, photographer_name: fd?.get('photographer_name') || null, width: null, height: null, duration: null, uploaded_at: iso(Date.now()) };
    db.media.unshift(m);
    return mediaOut(m);
  }],
  ['get', /^\/events\/([^/]+)\/media\/download\.zip$/, () => new Blob(['Mock zip. The real backend streams the photos here.'], { type: 'application/zip' })],
  ['get', /^\/events\/([^/]+)\/wall$/, (c, [id]) => {
    const ev = findEvent(id, c);
    const approved = db.media.filter((m) => m.event_id === id && m.status === 'approved' && m.media_type === 'photo');
    return { event_name: ev.name, upload_url: `${location.origin}/e/${ev.event_token}`, total_approved: approved.length, media: approved.slice(0, 30).map(mediaOut) };
  }],
  ['post', /^\/events\/([^/]+)\/close$/, (c, [id]) => { const ev = findEvent(id, c); ev.status = 'ended'; return eventOut(ev); }],
  ['post', /^\/events\/([^/]+)\/rotate-token$/, (c, [id]) => { const ev = findEvent(id, c); ev.event_token = Math.random().toString(36).slice(2, 10); return eventOut(ev); }],
  ['get', /^\/events\/([^/]+)\/photographer-link$/, (c, [id]) => { const t = findEvent(id, c).photographer_token; return { token: t, url: t ? `${location.origin}/p/${t}` : null }; }],
  ['post', /^\/events\/([^/]+)\/photographer-link$/, (c, [id]) => { const ev = findEvent(id, c); ev.photographer_token = `ph${Math.random().toString(36).slice(2, 10)}`; return { token: ev.photographer_token, url: `${location.origin}/p/${ev.photographer_token}` }; }],
  ['delete', /^\/events\/([^/]+)\/photographer-link$/, (c, [id]) => { findEvent(id, c).photographer_token = null; return null; }],
  ['get', /^\/photographer\/([^/]+)$/, (c, [tok]) => {
    const ev = db.events.find((e) => e.photographer_token === tok) || (tok === 'demo' ? db.events[0] : null);
    if (!ev) throw new MockError(404, 'Not found', c);
    return { event_name: ev.name, host_name: 'Ama', status: ev.status };
  }],
  ['post', /^\/photographer\/([^/]+)\/upload$/, async (c, [tok]) => {
    const ev = db.events.find((e) => e.photographer_token === tok) || db.events[0];
    const fd = fileFrom(c); const file = fd.get('file');
    const url = await toDataUrl(file);
    const m = { id: uid(), event_id: ev.id, media_type: file.type.startsWith('video') ? 'video' : 'photo', url, thumbnail_url: url, status: 'approved', source: 'photographer', guest: null, photographer_name: fd.get('photographer_name') || 'Photographer', width: null, height: null, duration: null, uploaded_at: iso(Date.now()), ai: { checked: false, flags: [], tags: [] } };
    db.media.unshift(m);
    return mediaOut(m);
  }],
  ['get', /^\/events\/([^/]+)\/share$/, (c, [id]) => db.links.filter((l) => l.event_id === id)],
  ['post', /^\/events\/([^/]+)\/share$/, (c, [id], body) => {
    const token = Math.random().toString(36).slice(2, 12);
    const l = { id: uid(), event_id: id, token, url: `${location.origin}/share/${token}`, expires_at: iso(Date.now() + (body.hours || 24) * 3600e3), is_active: true, is_expired: false, view_count: 0, allow_downloads: !!body.allow_downloads, created_at: iso(Date.now()) };
    db.links.unshift(l);
    return l;
  }],
  ['delete', /^\/share\/links\/([^/]+)$/, (c, [id]) => { db.links.forEach((l) => { if (l.id === id) l.is_active = false; }); return null; }],

  ['get', /^\/guest\/([^/]+)$/, (c, [tok]) => {
    const ev = db.events.find((e) => e.event_token === tok) || (tok === 'demo' ? db.events[0] : null);
    if (!ev) throw new MockError(404, 'This event link is not valid.', c);
    const { require_approval, disposable_mode, shot_limit, reveal_at } = ev.settings;
    return { event_name: ev.name, event_type: ev.event_type, host_name: 'Ama', status: ev.status, settings: { require_approval, disposable_mode, shot_limit, reveal_at } };
  }],
  ['post', /^\/guest\/([^/]+)\/join$/, (c, [tok], body) => {
    const ev = db.events.find((e) => e.event_token === tok) || db.events[0];
    const g = { id: uid(), event_id: ev.id, name: body.name };
    db.guests.push(g);
    const token = `gt-${g.id}`;
    db.guestTokens[token] = { guest: g, ev, shots: ev.settings.disposable_mode ? ev.settings.shot_limit : null };
    return { guest_id: g.id, guest_token: token, name: g.name, shots_left: db.guestTokens[token].shots };
  }],
  ['post', /^\/guest\/([^/]+)\/upload$/, async (c) => {
    const s = db.guestTokens[c.headers['X-Guest-Token']];
    if (!s) throw new MockError(401, 'Please join the event again.', c);
    if (s.shots === 0) throw new MockError(409, 'shot_limit', c);
    const fd = fileFrom(c); const file = fd.get('file');
    const url = await toDataUrl(file);
    const m = { id: uid(), event_id: s.ev.id, media_type: file.type.startsWith('video') ? 'video' : 'photo', url, thumbnail_url: url, status: s.ev.settings.require_approval ? 'pending' : 'approved', source: 'guest', guest: { id: s.guest.id, name: s.guest.name }, photographer_name: null, width: null, height: null, duration: null, uploaded_at: iso(Date.now()) };
    db.media.unshift(m);
    if (s.shots != null) s.shots -= 1;
    return { media_id: m.id, status: m.status, shots_left: s.shots };
  }],
  ['get', /^\/guest\/([^/]+)\/mine$/, (c) => {
    const s = db.guestTokens[c.headers['X-Guest-Token']];
    if (!s) throw new MockError(401, 'Please join the event again.', c);
    const developed = !s.ev.settings.disposable_mode || new Date(s.ev.settings.reveal_at) < new Date();
    return { shots_left: s.shots, reveal_at: s.ev.settings.reveal_at, media: db.media.filter((m) => m.guest?.id === s.guest.id).map((m) => ({ id: m.id, media_type: m.media_type, thumbnail_url: developed ? m.thumbnail_url : null, developed, uploaded_at: m.uploaded_at })) };
  }],

  ['get', /^\/share\/([^/]+)$/, (c, [tok]) => {
    const l = db.links.find((x) => x.token === tok);
    if (!l || !l.is_active) throw new MockError(410, 'This link has expired.', c);
    const ev = db.events.find((e) => e.id === l.event_id);
    const list = db.media.filter((m) => m.event_id === ev.id && m.status === 'approved');
    return { event_name: ev.name, host_name: 'Ama', expires_at: l.expires_at, time_remaining: Math.floor((new Date(l.expires_at) - Date.now()) / 1000), allow_downloads: l.allow_downloads, total: list.length, media: list.map(mediaOut) };
  }],
  ['post', /^\/share\/([^/]+)\/screenshot-detected$/, () => null],
  ['post', /^\/share\/([^/]+)\/find-me$/, (c, [tok]) => {
    if (fileFrom(c)?.get('consent') !== 'true') throw new MockError(422, 'consent_required', c);
    const l = db.links.find((x) => x.token === tok);
    const list = db.media.filter((m) => m.event_id === l?.event_id && m.status === 'approved' && m.media_type === 'photo');
    const picked = list.filter((_, i) => i % 4 === 1);
    return { matched: picked.length, media: picked.map(mediaOut) };
  }],
];

function findEvent(id, c) {
  const ev = db.events.find((e) => e.id === id);
  if (!ev) throw new MockError(404, 'Event not found', c);
  return ev;
}

function toDataUrl(file) {
  return new Promise((resolve) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => resolve(photo(Math.floor(Math.random() * 8)));
    r.readAsDataURL(file);
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function mockAdapter(config) {
  const base = config.baseURL || '';
  let url = config.url.startsWith(base) ? config.url.slice(base.length) : config.url;
  url = url.split('?')[0];
  const method = (config.method || 'get').toLowerCase();
  await sleep(method === 'get' ? 220 : 380);
  for (const [m, re, handler] of routes) {
    if (m !== method) continue;
    const match = url.match(re);
    if (!match) continue;
    let body = config.data;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch { /* not json */ } }
    if (config.onUploadProgress) { config.onUploadProgress({ loaded: 1, total: 2 }); await sleep(250); config.onUploadProgress({ loaded: 2, total: 2 }); }
    const result = await handler(config, match.slice(1), body || {});
    return { data: result, status: result === null ? 204 : 200, statusText: 'OK', headers: {}, config, request: {} };
  }
  throw new MockError(404, `No mock for ${method.toUpperCase()} ${url}`, config);
}
