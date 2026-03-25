import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import Masonry from 'react-masonry-css';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock,
  Camera,
  Image,
  Video,
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Eye,
} from 'lucide-react';
import { LogoIcon, LogoFull } from '../components/brand/Logo';
import api from '../services/api';

const MASONRY_BREAKPOINTS = {
  default: 3,
  1024: 2,
  640: 1,
};

function formatCountdown(seconds) {
  if (seconds <= 0) return '00:00:00';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function ExpiredState() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-center justify-center p-6">
      <div className="max-w-md w-full text-center animate-fade-in">
        {/* Hourglass illustration */}
        <div className="relative mx-auto mb-8 w-28 h-28">
          <div className="absolute inset-0 bg-accent/5 rounded-full animate-pulse" />
          <div className="absolute inset-2 bg-accent/10 rounded-full" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Clock size={48} className="text-accent/40" strokeWidth={1.5} />
          </div>
        </div>

        <h1 className="text-2xl font-bold text-primary mb-3">
          This share link has expired
        </h1>
        <p className="text-text-secondary leading-relaxed mb-8">
          Links are active for 24 hours after creation. Ask the event organizer to generate a new link if you'd like to view the gallery.
        </p>

        <LogoFull iconSize={28} className="justify-center opacity-50" />
      </div>
    </div>
  );
}

function ShareMediaCard({ item, onClick }) {
  const [loaded, setLoaded] = useState(false);
  const isVideo = item.media_type === 'video';
  const thumbnailSrc = item.thumbnail_url || item.cloudinary_url;

  return (
    <div
      onClick={() => onClick(item)}
      onContextMenu={(e) => {
        e.preventDefault();
      }}
      className="group relative rounded-xl overflow-hidden cursor-pointer
        transition-all duration-300 ease-out
        hover:scale-[1.02] hover:shadow-elevated select-none"
    >
      {!loaded && (
        <div className="absolute inset-0 bg-gray-200 animate-shimmer" />
      )}

      <img
        src={thumbnailSrc}
        alt=""
        loading="lazy"
        draggable={false}
        onLoad={() => setLoaded(true)}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full block transition-opacity duration-300 pointer-events-auto ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent
        opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      {/* Video play icon */}
      {isVideo && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-12 h-12 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center
            group-hover:scale-110 transition-transform duration-300">
            <Play size={20} className="text-white ml-0.5" fill="white" />
          </div>
        </div>
      )}

      {/* Type badge */}
      <div className="absolute bottom-2 left-2">
        <div className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold uppercase tracking-wide
          backdrop-blur-md transition-all duration-300
          ${isVideo
            ? 'bg-purple-500/80 text-white'
            : 'bg-white/80 text-gray-700'
          }`}>
          {isVideo ? <Video size={10} /> : <Image size={10} />}
          {item.media_type}
        </div>
      </div>

      {/* No download button for shared view */}
    </div>
  );
}

function ShareLightbox({ items, currentIndex, onClose, onNavigate }) {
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

  useEffect(() => {
    const handler = (e) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose, handlePrev, handleNext]);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = ''; };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 animate-lightbox-in"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        className="absolute inset-0 bg-black/95 backdrop-blur-sm"
        onClick={onClose}
      />

      <button
        onClick={onClose}
        className="absolute top-4 right-4 z-10 w-10 h-10 bg-white/10 hover:bg-white/20
          rounded-full flex items-center justify-center transition-colors"
      >
        <X size={20} className="text-white" />
      </button>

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

      <div className="absolute inset-0 flex items-center justify-center p-16 pt-16 pb-24">
        {isVideo ? (
          <video
            key={item.id}
            src={item.cloudinary_url}
            controls
            autoPlay
            controlsList="nodownload"
            disablePictureInPicture
            onContextMenu={(e) => e.preventDefault()}
            className="max-w-full max-h-full rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <img
            key={item.id}
            src={item.cloudinary_url}
            alt=""
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation();
              setZoomed(!zoomed);
            }}
            className={`max-h-full rounded-lg shadow-2xl transition-all duration-300 cursor-zoom-in select-none
              ${zoomed
                ? 'max-w-none scale-150 cursor-zoom-out'
                : 'max-w-full'
              }`}
          />
        )}
      </div>

      {/* Bottom bar — no download button */}
      <div className="absolute bottom-0 left-0 right-0 z-10
        bg-gradient-to-t from-black/80 to-transparent pt-12 pb-5 px-6">
        <div className="flex items-center justify-between max-w-4xl mx-auto">
          <div className="flex items-center gap-4 text-white/60 text-sm">
            <div className="flex items-center gap-1.5">
              {isVideo ? <Video size={14} /> : <Image size={14} />}
              <span className="capitalize">{item.media_type}</span>
            </div>
            <span className="text-white/30">
              {currentIndex + 1} / {items.length}
            </span>
          </div>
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
        </div>
      </div>
    </div>
  );
}

export default function ShareViewPage() {
  const { token } = useParams();
  const [gallery, setGallery] = useState(null);
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const timerRef = useRef(null);

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const res = await api.get(`/share/${token}`);
        setGallery(res.data);
        setTimeRemaining(res.data.time_remaining);
        document.title = `${res.data.event_name} — Shared Gallery`;
      } catch (err) {
        if (err.response?.status === 410 || err.response?.status === 404) {
          setExpired(true);
          document.title = 'Link Expired — Capture';
        } else {
          setError('Failed to load gallery');
        }
      } finally {
        setLoading(false);
      }
    };
    fetchGallery();
  }, [token]);

  // Countdown timer
  useEffect(() => {
    if (timeRemaining <= 0) return;

    timerRef.current = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timerRef.current);
          setExpired(true);
          document.title = 'Link Expired — Capture';
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [timeRemaining > 0]);

  // Disable right-click globally on this page
  useEffect(() => {
    const handler = (e) => e.preventDefault();
    document.addEventListener('contextmenu', handler);
    return () => document.removeEventListener('contextmenu', handler);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="w-12 h-12 border-3 border-accent/20 border-t-accent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-text-secondary text-sm">Loading gallery...</p>
        </div>
      </div>
    );
  }

  if (expired) return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
    >
      <ExpiredState />
    </motion.div>
  );

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-danger mb-2">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="text-sm text-accent hover:underline"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const media = gallery?.media || [];
  const photoCount = media.filter((m) => m.media_type === 'photo').length;
  const videoCount = media.filter((m) => m.media_type === 'video').length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50">
      {/* Gradient Hero Header */}
      <header className="bg-gradient-to-r from-accent via-indigo-600 to-purple-600 text-white">
        <div className="max-w-5xl mx-auto px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <LogoIcon size={28} variant="light" />
                <span className="text-white/60 text-sm font-medium">Shared Gallery</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold">{gallery.event_name}</h1>
              <div className="flex items-center gap-4 text-sm text-white/70 mt-2">
                <span className="flex items-center gap-1">
                  <Image size={12} />
                  {photoCount} photos
                </span>
                <span className="flex items-center gap-1">
                  <Video size={12} />
                  {videoCount} videos
                </span>
              </div>
            </div>

            {/* Elegant countdown timer */}
            <div className={`rounded-xl px-4 py-3 backdrop-blur-sm text-center ${
              timeRemaining < 3600
                ? 'bg-amber-500/20 border border-amber-400/30'
                : 'bg-white/10 border border-white/20'
            }`}>
              <p className="text-[10px] uppercase tracking-wider text-white/60 mb-1">Expires in</p>
              <div className="flex items-center gap-1 font-mono">
                {formatCountdown(timeRemaining).split(':').map((unit, i) => (
                  <span key={i} className="flex items-center">
                    {i > 0 && <span className="text-white/40 mx-0.5">:</span>}
                    <span className={`text-lg font-bold px-1.5 py-0.5 rounded ${
                      timeRemaining < 3600
                        ? 'bg-amber-500/20 text-amber-200'
                        : 'bg-white/10'
                    }`}>
                      {unit}
                    </span>
                  </span>
                ))}
              </div>
              {timeRemaining < 3600 && (
                <p className="text-[10px] text-amber-300 mt-1">Expiring soon</p>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Gallery Content */}
      <main className="max-w-5xl mx-auto px-6 py-8">
        {media.length === 0 ? (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-20 h-20 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
              <Camera size={32} className="text-gray-400" />
            </div>
            <h3 className="text-lg font-semibold text-primary mb-2">No photos yet</h3>
            <p className="text-text-secondary text-sm">
              This gallery is empty. Check back later!
            </p>
          </div>
        ) : (
          <div className="animate-slide-up">
            <Masonry
              breakpointCols={MASONRY_BREAKPOINTS}
              className="masonry-grid"
              columnClassName="masonry-grid-column"
            >
              {media.map((item, index) => (
                <ShareMediaCard
                  key={item.id}
                  item={item}
                  onClick={() => setLightboxIndex(index)}
                />
              ))}
            </Masonry>
          </div>
        )}
      </main>

      {/* Branding footer */}
      <footer className="text-center py-6 border-t border-gray-100">
        <LogoFull iconSize={20} className="justify-center opacity-40" />
      </footer>

      {/* Lightbox — no download */}
      {lightboxIndex >= 0 && (
        <ShareLightbox
          items={media}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(-1)}
          onNavigate={setLightboxIndex}
        />
      )}
    </div>
  );
}
