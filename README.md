# Ora (frontend)

Private event photos. Guests scan a QR code, join with a first name and shoot; the host reviews,
shares expiring view-only links, runs a live photo wall and downloads everything as a zip.

React 19 · Vite · Tailwind · Framer Motion.

## Run it

```bash
npm install
npm run dev                 # talks to VITE_API_URL, or http://<host>:8000/api
VITE_MOCK=1 npm run dev     # no backend needed: the whole API is served from memory
```

With `VITE_MOCK=1`, sign in with any username and password. Guest flow: `/e/demo`. Shared link: `/share/demo-share`.

## Map

| Route | Screen |
|---|---|
| `/events` | All events, create an event |
| `/events/:id` | Overview: QR, numbers, review preview, activity |
| `/events/:id/photos` | Review queue, filters, bulk approve/hide/delete, uploads, zip |
| `/events/:id/wall`, `/wall/present` | Live wall launcher and full-screen wall |
| `/events/:id/share` | Expiring share links |
| `/events/:id/settings` | Approval, disposable mode, shot limit, reveal time |
| `/events/:id/print` | Printable table card |
| `/e/:token`, `/camera`, `/mine` | Guest join, camera, "My photos" |
| `/share/:token`, `/find-me` | Shared gallery and selfie search (asks for consent first) |
| `/p/:token` | Upload-only page for a hired photographer |

`/upload/:token` (old QR codes) redirects to `/e/:token`.

## Where things live

- `src/services/ora.js`: every API call, matching the v2 contract (`ora/api-contract.md` in the project files).
- `src/services/mock.js`: in-memory version of the same contract.
- `src/services/uploadQueue.js`: guest uploads go to IndexedDB first and retry with a `client_id`, so weak signal never loses a shot.
- `src/lib/motion.js` and `tailwind.config.js`: motion and colour tokens from the design (peach `#FFE5D4`, coral `#FF6B4A`, teal `#2B7E7A`).
