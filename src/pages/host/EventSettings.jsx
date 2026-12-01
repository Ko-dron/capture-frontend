import { useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import Field from '../../components/ui/Field';
import Spinner from '../../components/ui/Spinner';
import { events } from '../../services/ora';
import { useToast } from '../../context/ToastContext';
import { EVENT_TYPES } from '../../utils/constants';
import { apiError } from '../../utils/format';

function Toggle({ checked, onChange, label, hint }) {
  return (
    <label className="flex items-start justify-between gap-6 cursor-pointer py-4 border-b border-line last:border-0">
      <span className="flex flex-col gap-0.5"><span className="font-semibold">{label}</span><span className="text-sm text-ink-3 leading-relaxed">{hint}</span></span>
      <span className="relative shrink-0 mt-0.5">
        <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span className="block w-12 h-7 rounded-full bg-edge peer-checked:bg-teal transition-colors duration-200" />
        <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow transition-transform duration-200 ease-press peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

const toLocal = (iso) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '');

export default function EventSettings() {
  const { event, setEvent } = useOutletContext();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [form, setForm] = useState({
    name: event.name, event_type: event.event_type,
    ...event.settings, reveal_at: toLocal(event.settings.reveal_at),
  });
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const updated = await events.update(event.id, {
        name: form.name.trim(), event_type: form.event_type,
        settings: {
          require_approval: form.require_approval,
          ai_assist: form.ai_assist ?? true,
          face_search: !!form.face_search,
          disposable_mode: form.disposable_mode,
          shot_limit: form.disposable_mode ? Number(form.shot_limit) || null : null,
          reveal_at: form.disposable_mode && form.reveal_at ? new Date(form.reveal_at).toISOString() : null,
        },
      });
      setEvent(updated);
      success('Settings saved');
    } catch (err) { error(apiError(err)); } finally { setBusy(false); }
  };

  const closeNow = async () => {
    if (!window.confirm('End the event now? Guests won’t be able to add photos, and face search data is deleted.')) return;
    try { setEvent(await events.close(event.id)); success('Event ended'); } catch (err) { error(apiError(err)); }
  };

  const rotate = async () => {
    if (!window.confirm('Make a new guest link and QR code? The old QR code will stop working, so reprint any table cards.')) return;
    try { setEvent(await events.rotateToken(event.id)); success('New guest link ready'); } catch (err) { error(apiError(err)); }
  };

  const remove = async () => {
    if (window.prompt(`Type the event name to delete it and all its photos:\n${event.name}`) !== event.name) return;
    try { await events.remove(event.id); navigate('/events', { replace: true }); } catch (err) { error(apiError(err)); }
  };

  return (
    <form onSubmit={save} className="flex flex-col gap-6 max-w-2xl">
      <h1 className="text-[40px] leading-none font-bold tracking-[-0.03em]">Settings</h1>

      <section className="card p-6 flex flex-col gap-5">
        <Field label="Event name" value={form.name} maxLength={100} onChange={(e) => set('name')(e.target.value)} />
        <label className="flex flex-col gap-2">
          <span className="label">Kind of event</span>
          <select className="input" value={form.event_type} onChange={(e) => set('event_type')(e.target.value)}>
            {EVENT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
        </label>
      </section>

      <section className="card px-6 py-2">
        <Toggle checked={form.require_approval} onChange={set('require_approval')} label="Review guest photos first"
          hint="New guest uploads wait in your review queue before they reach shared links or the live wall." />
        <Toggle checked={form.disposable_mode} onChange={set('disposable_mode')} label="Disposable camera mode"
          hint="Guests get a limited number of shots and can’t see them until they develop." />
        <Toggle checked={form.ai_assist ?? true} onChange={set('ai_assist')} label="AI helper"
          hint="Flags blurry, dark or accidental shots in the review queue and adds search tags. Photos are checked, never used for training." />
        <Toggle checked={!!form.face_search} onChange={set('face_search')} label="Find my photos"
          hint="Lets people with a share link find photos of themselves with a selfie. Face data is deleted when the event closes." />
        {form.disposable_mode && (
          <div className="grid sm:grid-cols-2 gap-4 py-4">
            <Field label="Shots per guest" type="number" min={1} max={200} value={form.shot_limit ?? 24} onChange={(e) => set('shot_limit')(e.target.value)} />
            <Field label="Photos develop at" type="datetime-local" value={form.reveal_at} onChange={(e) => set('reveal_at')(e.target.value)} hint="Leave empty to develop when the event ends" />
          </div>
        )}
      </section>

      <button type="submit" className="btn-teal self-start" disabled={busy || !form.name.trim()}>{busy ? <Spinner size={18} /> : 'Save changes'}</button>

      <section className="card px-6 py-2">
        <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-line">
          <span className="flex flex-col gap-0.5"><span className="font-semibold">New guest link</span><span className="text-sm text-ink-3">If the QR code got out beyond your guests. The old one stops working.</span></span>
          <button type="button" className="btn-ghost btn-sm" onClick={rotate}>Make new link</button>
        </div>
        {event.status !== 'ended' && (
          <div className="flex flex-wrap items-center justify-between gap-4 py-4 border-b border-line">
            <span className="flex flex-col gap-0.5"><span className="font-semibold">End the event</span><span className="text-sm text-ink-3">Stops new uploads. Your photos and share links stay.</span></span>
            <button type="button" className="btn-ghost btn-sm" onClick={closeNow}>End now</button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4 py-4">
          <span className="flex flex-col gap-0.5"><span className="font-semibold text-coral-ink">Delete event</span><span className="text-sm text-ink-3">Removes the event and every photo in it. This can’t be undone.</span></span>
          <button type="button" onClick={remove} className="btn btn-sm bg-coral-soft text-coral-ink hover:bg-[#ffd2c4]">Delete</button>
        </div>
      </section>
    </form>
  );
}
