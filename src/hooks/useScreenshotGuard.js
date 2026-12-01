import { useEffect } from 'react';

// Best-effort screenshot signal for shared galleries. Browsers can't block
// screenshots; we only catch the common keyboard shortcuts, tell the host,
// and show the viewer a gentle reminder.
export default function useScreenshotGuard(onDetected) {
  useEffect(() => {
    const onKey = (e) => {
      const mac = e.metaKey && e.shiftKey && ['3', '4', '5'].includes(e.key);
      const win = e.key === 'PrintScreen' || (e.metaKey && e.shiftKey && (e.key === 's' || e.key === 'S'));
      if (mac || win) onDetected();
    };
    const noMenu = (e) => { if (e.target.tagName === 'IMG' || e.target.tagName === 'VIDEO') e.preventDefault(); };
    window.addEventListener('keyup', onKey);
    window.addEventListener('keydown', onKey);
    document.addEventListener('contextmenu', noMenu);
    return () => {
      window.removeEventListener('keyup', onKey);
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('contextmenu', noMenu);
    };
  }, [onDetected]);
}
