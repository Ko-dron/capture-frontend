// Typed calls for the Ora API v2. The contract lives in the project files
// (ora/api-contract.md); keep the two in step.
import api from './api';

const data = (p) => p.then((r) => r.data);

export const auth = {
  me: () => data(api.get('/auth/me')),
};

export const events = {
  list: () => data(api.get('/events')),
  create: (body) => data(api.post('/events', body)),
  get: (id) => data(api.get(`/events/${id}`)),
  update: (id, body) => data(api.patch(`/events/${id}`, body)),
  remove: (id) => api.delete(`/events/${id}`),
  activity: (id, limit = 8) => data(api.get(`/events/${id}/activity`, { params: { limit } })),
  guests: (id) => data(api.get(`/events/${id}/guests`)),
  wall: (id, since) => data(api.get(`/events/${id}/wall`, { params: since ? { since } : {} })),
  close: (id) => data(api.post(`/events/${id}/close`)),
  rotateToken: (id) => data(api.post(`/events/${id}/rotate-token`)),
  photographerLink: (id) => data(api.get(`/events/${id}/photographer-link`)),
  createPhotographerLink: (id) => data(api.post(`/events/${id}/photographer-link`)),
  revokePhotographerLink: (id) => api.delete(`/events/${id}/photographer-link`),
};

export const photographer = {
  event: (token) => data(api.get(`/photographer/${token}`)),
  upload: (token, file, { name, clientId, onProgress } = {}) => {
    const fd = new FormData();
    fd.append('file', file);
    if (name) fd.append('photographer_name', name);
    if (clientId) fd.append('client_id', clientId);
    return data(api.post(`/photographer/${token}/upload`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress?.(e.total ? e.loaded / e.total : 0),
    }));
  },
};

export const media = {
  list: (eventId, params) => data(api.get(`/events/${eventId}/media`, { params })),
  bulk: (eventId, ids, action) => data(api.post(`/events/${eventId}/media/bulk`, { ids, action })),
  upload: (eventId, file, { source = 'host', photographerName, onProgress } = {}) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('source', source);
    if (photographerName) fd.append('photographer_name', photographerName);
    return data(api.post(`/events/${eventId}/media/upload`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress?.(e.total ? e.loaded / e.total : 0),
    }));
  },
  zipUrl: (eventId, params = { status: 'approved' }) => {
    const q = new URLSearchParams(params).toString();
    return `${api.defaults.baseURL}/events/${eventId}/media/download.zip?${q}`;
  },
  downloadZip: async (eventId, params = { status: 'approved' }, filename = 'ora-photos.zip') => {
    const res = await api.get(`/events/${eventId}/media/download.zip`, { params, responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
};

const guestHeaders = (token) => ({ 'X-Guest-Token': token });

export const guest = {
  event: (eventToken) => data(api.get(`/guest/${eventToken}`)),
  join: (eventToken, name) => data(api.post(`/guest/${eventToken}/join`, { name })),
  upload: (eventToken, guestToken, file, { clientId, origin = 'camera', onProgress } = {}) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('client_id', clientId);
    fd.append('origin', origin);
    return data(api.post(`/guest/${eventToken}/upload`, fd, {
      headers: { ...guestHeaders(guestToken), 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (e) => onProgress?.(e.total ? e.loaded / e.total : 0),
    }));
  },
  rename: (eventToken, guestToken, name) => data(api.patch(`/guest/${eventToken}/me`, { name }, { headers: guestHeaders(guestToken) })),
  mine: (eventToken, guestToken) => data(api.get(`/guest/${eventToken}/mine`, { headers: guestHeaders(guestToken) })),
};

export const share = {
  list: (eventId) => data(api.get(`/events/${eventId}/share`)),
  create: (eventId, body = { hours: 24, allow_downloads: false }) => data(api.post(`/events/${eventId}/share`, body)),
  revoke: (linkId) => api.delete(`/share/links/${linkId}`),
  view: (token) => data(api.get(`/share/${token}`)),
  screenshot: (token) => api.post(`/share/${token}/screenshot-detected`).catch(() => {}),
  findMe: (token, selfie) => {
    const fd = new FormData();
    fd.append('selfie', selfie);
    fd.append('consent', 'true');
    return data(api.post(`/share/${token}/find-me`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
};

export function guestUrl(eventToken) {
  return `${window.location.origin}/e/${eventToken}`;
}
