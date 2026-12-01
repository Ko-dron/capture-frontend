import { useRef } from 'react';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Copy, Download, Printer } from 'lucide-react';
import { Link } from 'react-router-dom';
import { guestUrl } from '../../services/ora';
import { useToast } from '../../context/ToastContext';

export default function GuestQR({ event }) {
  const url = guestUrl(event.event_token);
  const canvasWrap = useRef(null);
  const { success } = useToast();

  const copy = async () => {
    try { await navigator.clipboard.writeText(url); success('Guest link copied'); } catch { /* clipboard blocked */ }
  };
  const download = () => {
    const canvas = canvasWrap.current?.querySelector('canvas');
    if (!canvas) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${event.name.replace(/[^\w-]+/g, '-')}-qr.png`;
    a.click();
  };

  return (
    <section className="card p-6 flex flex-wrap items-center gap-6">
      <div className="p-2 bg-white rounded-xl border border-line">
        <QRCodeSVG value={url} size={148} fgColor="#14302E" level="M" title="Guest QR code" />
      </div>
      <div ref={canvasWrap} className="hidden"><QRCodeCanvas value={url} size={1024} fgColor="#14302E" marginSize={4} level="M" /></div>
      <div className="flex-1 min-w-[180px] flex flex-col gap-2.5">
        <h2 className="font-sans text-lg font-semibold tracking-normal">Guest QR code</h2>
        <p className="text-sm text-ink-2 leading-relaxed">Print it on tables or show it on a screen. Guests join with a first name, no account.</p>
        <div className="flex flex-wrap gap-2 mt-1">
          <Link to="print" className="btn-ghost btn-sm"><Printer size={15} /> Table card</Link>
          <button onClick={download} className="btn-ghost btn-sm"><Download size={15} /> PNG</button>
          <button onClick={copy} className="btn-ghost btn-sm"><Copy size={15} /> Copy link</button>
        </div>
      </div>
    </section>
  );
}
