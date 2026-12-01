import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { ease } from '../../lib/motion';

export default function Modal({ open, onClose, title, children, width = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = prev; };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }}>
          <div className="absolute inset-0 bg-ink/40" onClick={onClose} aria-hidden="true" />
          <motion.div role="dialog" aria-modal="true" aria-label={title}
            className={`relative w-full ${width} bg-paper rounded-t-3xl sm:rounded-2xl shadow-pop p-6 pb-safe`}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1, transition: { duration: 0.3, ease: ease.out } }}
            exit={{ y: 24, opacity: 0, transition: { duration: 0.18, ease: ease.in } }}>
            <div className="flex items-start justify-between gap-4 mb-5">
              <h2 className="text-2xl font-bold">{title}</h2>
              <button onClick={onClose} aria-label="Close" className="w-10 h-10 -mr-2 -mt-1 rounded-full flex items-center justify-center hover:bg-peach transition active:scale-95">
                <X size={20} />
              </button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
