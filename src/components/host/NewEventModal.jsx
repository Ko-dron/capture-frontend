import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from '../ui/Modal';
import Field from '../ui/Field';
import Spinner from '../ui/Spinner';
import { EVENT_TYPES } from '../../utils/constants';
import { events } from '../../services/ora';
import { useToast } from '../../context/ToastContext';
import { apiError } from '../../utils/format';

export default function NewEventModal({ open, onClose }) {
  const navigate = useNavigate();
  const { error: toastError } = useToast();
  const [form, setForm] = useState({ name: '', event_type: 'birthday', date: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setBusy(true);
    try {
      const ev = await events.create({
        name: form.name.trim(),
        event_type: form.event_type,
        starts_at: form.date ? new Date(`${form.date}T12:00:00`).toISOString() : null,
      });
      onClose();
      navigate(`/events/${ev.id}`);
    } catch (err) {
      toastError(apiError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="New event">
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field label="Event name" placeholder="Ama’s 30th" value={form.name} maxLength={100} autoFocus
          onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <fieldset className="flex flex-col gap-2">
          <legend className="label mb-2">Kind of event</legend>
          <div className="flex flex-wrap gap-2">
            {EVENT_TYPES.map((t) => (
              <label key={t.value} className={`chip h-10 px-4 cursor-pointer border transition ${form.event_type === t.value ? 'bg-teal text-white border-teal' : 'bg-white border-edge text-ink hover:bg-peach/60'}`}>
                <input type="radio" name="event_type" value={t.value} className="sr-only"
                  checked={form.event_type === t.value} onChange={() => setForm({ ...form, event_type: t.value })} />
                {t.label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Date" type="date" hint="Optional" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
        <button type="submit" className="btn-primary btn-lg w-full mt-1" disabled={busy || !form.name.trim()}>
          {busy ? <Spinner size={20} /> : 'Create event'}
        </button>
      </form>
    </Modal>
  );
}
