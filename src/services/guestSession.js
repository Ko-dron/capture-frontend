// Remembers a guest's join per event on this device, so a refresh or a
// second scan of the QR code doesn't ask for their name again.
const key = (eventToken) => `ora-guest-${eventToken}`;

export function getGuest(eventToken) {
  try { return JSON.parse(localStorage.getItem(key(eventToken)) || 'null'); } catch { return null; }
}

export function saveGuest(eventToken, session) {
  try { localStorage.setItem(key(eventToken), JSON.stringify(session)); } catch { /* private mode */ }
}

export function clearGuest(eventToken) {
  try { localStorage.removeItem(key(eventToken)); } catch { /* private mode */ }
}
