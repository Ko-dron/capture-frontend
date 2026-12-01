import { useCallback, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronRight, ScanFace } from 'lucide-react';
import Expired from '../../components/share/Expired';
import useShare from '../../hooks/useShare';
import { LogoMark } from '../../components/ui/Logo';
import { CountdownPill } from '../../components/ui/Pills';
import { PageSpinner } from '../../components/ui/Spinner';
import Thumb from '../../components/media/Thumb';
import Lightbox from '../../components/media/Lightbox';
import useCountdown from '../../hooks/useCountdown';
import useScreenshotGuard from '../../hooks/useScreenshotGuard';
import { share } from '../../services/ora';
import { formatDate, formatTime, plural } from '../../utils/format';
import { ease, spring } from '../../lib/motion';

export default function ShareView() {
  const { token } = useParams();
  const { gallery, state } = useShare(token);
  const left = useCountdown(gallery?.expires_at);
  const [open, setOpen] = useState(-1);
  const [notice, setNotice] = useState(false);
  const noticeTimer = useRef();

  const onShot = useCallback(() => {
    share.screenshot(token);
    setNotice(true);
    clearTimeout(noticeTimer.current);
    noticeTimer.current = setTimeout(() => setNotice(false), 4000);
  }, [token]);
  useScreenshotGuard(onShot);

  if (state === 'loading') return <PageSpinner />;
  if (state === 'expired' || (gallery && left === 0)) return <Expired />;
  if (state === 'error') return <div className="min-h-[60vh] flex items-center justify-center text-ink-2">Couldn’t load this gallery. Refresh to try again.</div>;

  const items = gallery.media;

  return (
    <div className="min-h-[100dvh] max-w-5xl mx-auto">
      <header className="px-5 sm:px-8 pt-safe pb-5 flex flex-col gap-3.5">
        <div className="flex items-center justify-between pt-4">
          <span className="inline-flex items-center gap-2 text-[13px] text-ink-3"><LogoMark size={20} /> Shared by {gallery.host_name || 'the host'}</span>
          <CountdownPill seconds={left} />
        </div>
        <h1 className="text-[38px] sm:text-5xl leading-none font-bold tracking-[-0.03em]">{gallery.event_name}</h1>
        <span className="text-sm text-ink-3">
          {plural(gallery.total, 'photo')} · {gallery.allow_downloads ? 'downloads on' : 'view-only'} · link expires {formatDate(gallery.expires_at)} {formatTime(gallery.expires_at)}
        </span>
        <Link to="find-me" className="mt-1 flex items-center gap-3 px-4 py-3.5 rounded-2xl bg-teal text-white sm:max-w-md lift">
          <ScanFace size={24} aria-hidden="true" />
          <span className="flex-1 flex flex-col"><span className="font-semibold">Find photos of me</span><span className="text-xs text-white/80">Take a selfie. It’s matched here, then deleted.</span></span>
          <ChevronRight size={18} aria-hidden="true" />
        </Link>
      </header>

      <ul className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 auto-rows-[124px] sm:auto-rows-[180px] gap-[3px] px-[3px] pb-8 [grid-auto-flow:dense]">
        {items.map((m, i) => (
          <motion.li key={m.id} className={i % 9 === 0 ? 'col-span-2 row-span-2' : ''}
            initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: Math.min(i * 0.03, 0.6), duration: 0.4, ease: ease.out } }}>
            <motion.button layoutId={`s-${m.id}`} transition={spring.photo} onClick={() => setOpen(i)} className="block w-full h-full" aria-label={`Open ${m.media_type} ${i + 1}`}>
              <Thumb item={m} className="w-full h-full" imgClassName="select-none" />
            </motion.button>
          </motion.li>
        ))}
      </ul>

      <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(-1)} layoutPrefix="s"
        allowDownload={gallery.allow_downloads} protect={!gallery.allow_downloads} />

      <AnimatePresence>
        {notice && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[70] w-[min(92vw,420px)] rounded-2xl bg-ink text-white px-4 py-3 text-sm shadow-pop" role="status">
            These photos are private to the event. {gallery.host_name || 'The host'} has been told a screenshot was taken.
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
