import { useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Download, X } from 'lucide-react';
import { spring } from '../../lib/motion';

// Full-screen viewer. The open photo shares a layoutId with its grid tile,
// so the thumbnail itself grows into the viewer and shrinks back on close.
export default function Lightbox({ items, index, onIndex, onClose, layoutPrefix = 'm', allowDownload = false, caption, protect = false }) {
  const open = index >= 0 && index < items.length;
  const item = open ? items[index] : null;

  const go = useCallback((d) => {
    if (!open) return;
    onIndex((index + d + items.length) % items.length);
  }, [open, index, items.length, onIndex]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, go, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div key="lb" className="fixed inset-0 z-[60] flex flex-col" role="dialog" aria-modal="true" aria-label="Photo viewer">
          <motion.div className="absolute inset-0 bg-night/95" onClick={onClose}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.2 } }} />
          <div className="relative z-10 flex items-center justify-between gap-3 px-4 pt-safe pb-3 text-night-text">
            <span className="font-mono text-sm text-night-muted">{index + 1} / {items.length}</span>
            <div className="flex items-center gap-2">
              {allowDownload && (
                <a href={item.url} download target="_blank" rel="noreferrer" aria-label="Download" className="w-11 h-11 rounded-full bg-night-2 flex items-center justify-center active:scale-95 transition">
                  <Download size={20} />
                </a>
              )}
              <button onClick={onClose} aria-label="Close viewer" className="w-11 h-11 rounded-full bg-night-2 flex items-center justify-center active:scale-95 transition">
                <X size={20} />
              </button>
            </div>
          </div>
          <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-4 pb-6"
            onContextMenu={protect ? (e) => e.preventDefault() : undefined}>
            <motion.div layoutId={`${layoutPrefix}-${item.id}`} transition={spring.photo}
              className="relative max-w-full max-h-full rounded-xl overflow-hidden"
              drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.25}
              onDragEnd={(_, info) => { if (info.offset.x < -80) go(1); else if (info.offset.x > 80) go(-1); }}>
              {item.media_type === 'video' ? (
                <video src={item.url} controls autoPlay playsInline className="max-h-[78vh] max-w-[92vw] block" controlsList={protect ? 'nodownload' : undefined} />
              ) : (
                <img src={item.url} alt="" draggable={false} className={`max-h-[78vh] max-w-[92vw] block object-contain ${protect ? 'select-none pointer-events-none' : ''}`} />
              )}
            </motion.div>
            {items.length > 1 && (
              <>
                <button onClick={() => go(-1)} aria-label="Previous photo" className="hidden sm:flex absolute left-4 w-12 h-12 rounded-full bg-night-2/90 text-white items-center justify-center active:scale-95 transition"><ChevronLeft /></button>
                <button onClick={() => go(1)} aria-label="Next photo" className="hidden sm:flex absolute right-4 w-12 h-12 rounded-full bg-night-2/90 text-white items-center justify-center active:scale-95 transition"><ChevronRight /></button>
              </>
            )}
          </div>
          {caption && <div className="relative z-10 text-center text-night-muted text-sm pb-safe">{caption(item)}</div>}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
