import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Printer } from 'lucide-react';
import { LogoMark } from '../../components/ui/Logo';
import { PageSpinner } from '../../components/ui/Spinner';
import { events, guestUrl } from '../../services/ora';

export default function TableCard() {
  const { eventId } = useParams();
  const [ev, setEv] = useState(null);
  useEffect(() => { events.get(eventId).then(setEv); }, [eventId]);
  if (!ev) return <PageSpinner />;
  return (
    <div className="min-h-screen flex flex-col items-center gap-6 py-10 print:py-0">
      <div className="flex gap-3 print:hidden">
        <Link to={`/events/${ev.id}`} className="btn-ghost">Back</Link>
        <button className="btn-primary" onClick={() => window.print()}><Printer size={17} /> Print</button>
      </div>
      <article className="w-[105mm] h-[148mm] bg-peach rounded-2xl print:rounded-none p-[10mm] flex flex-col items-center justify-between text-center shadow-lift print:shadow-none">
        <span className="inline-flex items-center gap-2"><LogoMark size={22} /><span className="font-display font-bold text-lg">ora</span></span>
        <div className="flex flex-col gap-1">
          <span className="text-ink-2">Add your photos to</span>
          <h1 className="text-[30px] leading-tight font-bold">{ev.name}</h1>
        </div>
        <div className="bg-white p-3 rounded-xl"><QRCodeSVG value={guestUrl(ev.event_token)} size={180} fgColor="#14302E" level="M" /></div>
        <div className="flex flex-col gap-1">
          <span className="font-semibold">Scan with your phone camera</span>
          <span className="text-sm text-ink-2">No app or account. Only the host sees your photos.</span>
        </div>
      </article>
    </div>
  );
}
