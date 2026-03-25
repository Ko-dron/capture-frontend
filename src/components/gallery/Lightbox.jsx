import { useEffect, useCallback, useState } from 'react';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Download,
  Image,
  Video,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

function getDownloadUrl(url) {
  if (!url || !url.includes('cloudinary')) return url;
  return url.replace('/upload/', '/upload/fl_attachment/');
}

function formatFileSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function Lightbox({ items, currentIndex, onClose, onNavigate }) {
  const [zoomed, setZoomed] = useState(false);

  const item = items[currentIndex];
  if (!item) return null;

  const isVideo = item.media_type === 'video';
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex < items.length - 1;

  const handlePrev = useCallback(() => {
    if (hasPrev) {
      onNavigate(currentIndex - 1);
      setZoomed(false);
    }
  }, [hasPrev, currentIndex, onNavigate]);

  const handleNext = useCallback(() => {
    if (hasNext) {
      onNavigate(currentIndex + 1);
      setZoomed(false);
    }
  }, [hasNext, currentIndex, onNavigate]);

  const handleDownload = () => {
    const url = getDownloadUrl(item.cloudinary_url);
    const a = document.createElement('a');
    a.href = url;
    a.download = '';
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, handlePrev, handleNext]);

  // Prevent body scroll
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div className="fixed inset-0 z-50 animate-lightbox-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/10 hover:bg-white/20
          rounded-full flex items-center justify-center transition-colors"
      >
        <X size={20} className="text-white" />
      </button>

      {/* Navigation arrows */}
      {hasPrev && (
        <button
          onClick={handlePrev}
          className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12
            bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center
            transition-all duration-200 hover:scale-110"
        >
          <ChevronLeft size={24} className="text-white" />
        </button>
      )}
      {hasNext && (
        <button
          onClick={handleNext}
          className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-12 h-12
            bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center
            transition-all duration-200 hover:scale-110"
        >
          <ChevronRight size={24} className="text-white" />
        </button>
      )}

      {/* Media content */}
      <div className="absolute inset-0 flex items-center justify-center p-16 pt-16 pb-24">
        {isVideo ? (
          <video
            key={item.id}
            src={item.cloudinary_url}
            controls
            autoPlay
            className="max-w-full max-h-full rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <img
            key={item.id}
            src={item.cloudinary_url}
            alt=""
            onClick={(e) => {
              e.stopPropagation();
              setZoomed(!zoomed);
            }}
            className={`max-h-full rounded-lg shadow-2xl transition-all duration-300 cursor-zoom-in
              ${zoomed
                ? 'max-w-none scale-150 cursor-zoom-out'
                : 'max-w-full'
              }`}
          />
        )}
      </div>

      {/* Bottom bar */}
      <div className="absolute bottom-0 left-0 right-0 z-10
        bg-gradient-to-t from-black/80 to-transparent pt-12 pb-5 px-6">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          {/* Media info */}
          <div className="flex items-center gap-4 text-white/60 text-sm">
            <div className="flex items-center gap-1.5">
              {isVideo ? <Video size={14} /> : <Image size={14} />}
              <span className="capitalize">{item.media_type}</span>
            </div>
            {item.file_size && (
              <span>{formatFileSize(item.file_size)}</span>
            )}
            {item.uploaded_at && (
              <span className="hidden sm:inline">{formatDate(item.uploaded_at)}</span>
            )}
            <span className="text-white/30">
              {currentIndex + 1} / {items.length}
            </span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {!isVideo && (
              <button
                onClick={() => setZoomed(!zoomed)}
                className="w-9 h-9 bg-white/10 hover:bg-white/20 rounded-lg
                  flex items-center justify-center transition-colors"
                title={zoomed ? 'Zoom out' : 'Zoom in'}
              >
                {zoomed ? (
                  <ZoomOut size={16} className="text-white" />
                ) : (
                  <ZoomIn size={16} className="text-white" />
                )}
              </button>
            )}
            <button
              onClick={handleDownload}
              className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20
                rounded-lg text-white text-sm font-medium transition-colors"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Download</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
