import { useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, ChevronLeft, Download, ShieldCheck } from 'lucide-react';
import { CountdownPill } from '../../components/ui/Pills';
import { PageSpinner } from '../../components/ui/Spinner';
import Thumb from '../../components/media/Thumb';
import Lightbox from '../../components/media/Lightbox';
import useCountdown from '../../hooks/useCountdown';
import { share } from '../../services/ora';
import Expired from '../../components/share/Expired';
import useShare from '../../hooks/useShare';
import { apiError } from '../../utils/format';
import { ease, spring } from '../../lib/motion';

export default function FindMe() {
  const { token } = useParams();
  const { gallery, state } = useShare(token);
  const left = useCountdown(gallery?.expires_at);
  const input = useRef(null);
  const [step, setStep] = useState('intro'); // intro | searching | results | unavailable | error
  const [selfie, setSelfie] = useState(null);
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [open, setOpen] = useState(-1);
  const [consent, setConsent] = useState(false);

  const onPick = async (file) => {
    if (!file) return;
    setSelfie(URL.createObjectURL(file));
    setStep('searching');
    try {
      const r = await share.findMe(token, file);
      setResult(r);
      setStep('results');
    } catch (e) {
      const status = e?.response?.status;
      setErr(apiError(e));
      // 501: no face service at all. 403: host turned it off. Neither is worth retrying.
      setStep(status === 501 || status === 403 ? 'unavailable' : 'error');
    }
  };

  if (state === 'loading') return <PageSpinner />;
  if (state !== 'ok' || left === 0) return <Expired />;

  const back = (
    <div className="flex items-center justify-between pt-4">
      <Link to=".." relative="path" aria-label="Back to all photos" className="w-11 h-11 rounded-full border border-edge bg-white flex items-center justify-center active:scale-95 transition"><ChevronLeft size={20} /></Link>
      <CountdownPill seconds={left} />
    </div>
  );

  return (
    <div className="min-h-[100dvh] max-w-md mx-auto px-5 pt-safe pb-safe flex flex-col gap-6">
      {back}
      <input ref={input} type="file" accept="image/*" capture="user" className="sr-only" onChange={(e) => onPick(e.target.files?.[0])} />
      <AnimatePresence mode="wait">
        {step === 'intro' && (
          <motion.div key="intro" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-5 flex-1">
            <h1 className="text-[34px] leading-tight font-bold">Find photos of you in {gallery.event_name}</h1>
            <p className="text-ink-2 leading-relaxed">Take a quick selfie. Ora compares it with the {gallery.total} shared photos and shows the ones you’re in.</p>
            <div className="flex gap-3 items-start p-4 rounded-2xl bg-teal-soft text-teal-dark text-sm leading-relaxed">
              <ShieldCheck size={18} className="shrink-0 mt-0.5" aria-hidden="true" />
              <span>Your selfie is used for this search only and deleted straight after. Faces are matched on Ora’s own server, never sent to an AI service.</span>
            </div>
            <label className="flex items-start gap-3 cursor-pointer text-sm leading-relaxed">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 w-5 h-5 shrink-0 accent-teal" />
              <span>I agree to Ora using this selfie once to find me in these photos. It isn’t stored.</span>
            </label>
            <button className="btn-primary btn-lg w-full mt-auto mb-4" disabled={!consent} onClick={() => input.current?.click()}><Camera size={20} /> Take a selfie</button>
          </motion.div>
        )}
        {step === 'searching' && (
          <motion.div key="search" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex-1 flex flex-col items-center justify-center gap-6 text-center">
            <div className="relative w-36 h-36">
              {selfie && <img src={selfie} alt="" className="w-full h-full rounded-full object-cover border-4 border-white shadow-lift" />}
              <motion.span className="absolute inset-[-10px] rounded-full border-[3px] border-teal border-t-transparent" animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.1, ease: 'linear' }} />
            </div>
            <p className="font-semibold text-lg">Looking through {gallery.total} photos…</p>
          </motion.div>
        )}
        {step === 'results' && (
          <motion.div key="res" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-5">
            <div className="flex items-center gap-4">
              {selfie && <img src={selfie} alt="" className="w-[72px] h-[72px] rounded-full object-cover border-[3px] border-white shadow-lift shrink-0" />}
              <div className="flex flex-col gap-1">
                <h1 className="text-[30px] leading-tight font-bold">{result.matched ? `You’re in ${result.matched} photo${result.matched === 1 ? '' : 's'}` : 'No matches this time'}</h1>
                <span className="text-sm text-ink-3">from {gallery.event_name}</span>
              </div>
            </div>
            <div className="flex gap-2.5 items-start p-3.5 rounded-2xl bg-teal-soft text-teal-dark text-[13px] leading-relaxed">
              <ShieldCheck size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
              Your selfie was used for this search only and has been deleted.
            </div>
            {result.matched > 0 ? (
              <ul className="grid grid-cols-2 gap-1.5">
                {result.media.map((m, i) => (
                  <motion.li key={m.id} initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1, transition: { delay: i * 0.06, duration: 0.35, ease: ease.out } }}>
                    <motion.button layoutId={`f-${m.id}`} transition={spring.photo} onClick={() => setOpen(i)} className="block w-full rounded-xl overflow-hidden" aria-label={`Open photo ${i + 1}`}>
                      <Thumb item={m} className="aspect-square" />
                    </motion.button>
                  </motion.li>
                ))}
              </ul>
            ) : (
              <p className="text-ink-2">Try again in better light, facing the camera.</p>
            )}
            <div className="flex flex-col gap-2 pb-4">
              {gallery.allow_downloads && result.matched > 0 && (
                <button className="btn-primary btn-lg w-full" onClick={() => result.media.forEach((m, i) => setTimeout(() => { const a = document.createElement('a'); a.href = m.url; a.download = ''; a.target = '_blank'; a.click(); }, i * 300))}>
                  <Download size={19} /> Save my {result.matched} photos
                </button>
              )}
              <button className="btn-ghost btn-lg w-full" onClick={() => { setStep('intro'); setResult(null); }}>Try another selfie</button>
            </div>
            <Lightbox items={result.media} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} layoutPrefix="f" allowDownload={gallery.allow_downloads} protect={!gallery.allow_downloads} />
          </motion.div>
        )}
        {(step === 'unavailable' || step === 'error') && (
          <motion.div key="na" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col gap-4 justify-center text-center items-center">
            <h1 className="text-3xl font-bold">{step === 'unavailable' ? 'Not available here' : 'That didn’t work'}</h1>
            <p className="text-ink-2">{err} Your selfie was not kept.</p>
            {step === 'error' && <button className="btn-primary" onClick={() => { setStep('intro'); setErr(''); }}>Try again</button>}
            <Link to=".." relative="path" className="btn-ghost">Back to all photos</Link>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
