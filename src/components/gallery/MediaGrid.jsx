import { useState, useEffect, useCallback, useRef } from 'react';
import Masonry from 'react-masonry-css';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image, Video, Camera, Loader2, AlertCircle,
  CheckSquare, Square, Download, RefreshCw, X,
} from 'lucide-react';
import MediaCard from './MediaCard';
import Lightbox from './Lightbox';
import useMedia from '../../hooks/useMedia';

const TABS = [
  { id: null, label: 'All' },
  { id: 'photo', label: 'Photos', icon: Image },
  { id: 'video', label: 'Videos', icon: Video },
];

const MASONRY_BREAKPOINTS = {
  default: 3,
  1024: 2,
  640: 1,
};

function SkeletonGrid() {
  // Use fixed heights to avoid hydration mismatch from Math.random
  const heights = [240, 300, 220, 280, 260, 310];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {heights.map((h, i) => (
        <div
          key={i}
          className="rounded-xl overflow-hidden animate-shimmer"
          style={{ height: `${h}px` }}
        />
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="text-center py-16 animate-fade-in">
      <div className="w-20 h-20 bg-gray-100 dark:bg-dark-surface rounded-3xl flex items-center justify-center mx-auto mb-5">
        <Camera size={32} className="text-gray-400" />
      </div>
      <h3 className="text-lg font-semibold text-primary mb-2">No captures yet</h3>
      <p className="text-text-secondary text-sm max-w-sm mx-auto leading-relaxed">
        Share your QR code with your guests to get started.
        Photos and videos will appear here once they start capturing moments!
      </p>
    </div>
  );
}

function getDownloadUrl(url) {
  if (!url || !url.includes('cloudinary')) return url;
  return url.replace('/upload/', '/upload/fl_attachment/');
}

export default function MediaGrid() {
  const {
    media,
    stats,
    loading,
    error,
    pagination,
    fetchMedia,
    fetchStats,
    deleteMedia,
    clearCache,
  } = useMedia();

  const [activeTab, setActiveTab] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(-1);
  const [initialLoad, setInitialLoad] = useState(true);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [refreshing, setRefreshing] = useState(false);

  // Pull-to-refresh state
  const containerRef = useRef(null);
  const touchStartY = useRef(0);
  const [pullDistance, setPullDistance] = useState(0);

  // Initial fetch
  useEffect(() => {
    const load = async () => {
      await Promise.all([
        fetchMedia(1, 20, activeTab),
        fetchStats(),
      ]);
      setInitialLoad(false);
    };
    load();
  }, []);

  const handleTabChange = useCallback(async (tabId) => {
    setActiveTab(tabId);
    setSelected(new Set());
    clearCache();
    await fetchMedia(1, 20, tabId);
  }, [fetchMedia, clearCache]);

  const handleLoadMore = useCallback(async () => {
    if (pagination.page < pagination.total_pages) {
      await fetchMedia(pagination.page + 1, pagination.per_page, activeTab);
    }
  }, [pagination, activeTab, fetchMedia]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    clearCache();
    await Promise.all([
      fetchMedia(1, 20, activeTab),
      fetchStats(),
    ]);
    setRefreshing(false);
  }, [activeTab, fetchMedia, fetchStats, clearCache]);

  // Pull-to-refresh handlers
  const handleTouchStart = useCallback((e) => {
    if (window.scrollY === 0) {
      touchStartY.current = e.touches[0].clientY;
    }
  }, []);

  const handleTouchMove = useCallback((e) => {
    if (touchStartY.current === 0) return;
    const diff = e.touches[0].clientY - touchStartY.current;
    if (diff > 0 && window.scrollY === 0) {
      setPullDistance(Math.min(diff * 0.4, 80));
    }
  }, []);

  const handleTouchEnd = useCallback(async () => {
    if (pullDistance > 60) {
      await handleRefresh();
    }
    setPullDistance(0);
    touchStartY.current = 0;
  }, [pullDistance, handleRefresh]);

  const toggleSelect = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBatchDownload = () => {
    const items = media.filter((m) => selected.has(m.id));
    items.forEach((item, i) => {
      setTimeout(() => {
        const url = getDownloadUrl(item.cloudinary_url);
        const a = document.createElement('a');
        a.href = url;
        a.download = '';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, i * 300);
    });
  };

  const handleDownloadAll = () => {
    media.forEach((item, i) => {
      setTimeout(() => {
        const url = getDownloadUrl(item.cloudinary_url);
        const a = document.createElement('a');
        a.href = url;
        a.download = '';
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, i * 300);
    });
  };

  const getTabCount = (tabId) => {
    if (!stats) return 0;
    if (tabId === null) return stats.total_uploads;
    if (tabId === 'photo') return stats.total_photos;
    if (tabId === 'video') return stats.total_videos;
    return 0;
  };

  const hasMore = pagination.page < pagination.total_pages;

  if (initialLoad && loading) {
    return (
      <div className="animate-slide-up">
        <div className="flex gap-2 mb-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-9 w-20 bg-gray-200 rounded-lg animate-shimmer" />
          ))}
        </div>
        <SkeletonGrid />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="animate-slide-up"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Pull-to-refresh indicator */}
      <AnimatePresence>
        {pullDistance > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: pullDistance, opacity: pullDistance > 40 ? 1 : 0.5 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex items-center justify-center overflow-hidden"
          >
            <RefreshCw size={20} className={`text-accent ${pullDistance > 60 ? 'animate-spin' : ''}`} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toolbar: tabs + actions */}
      <div className="flex items-center justify-between gap-2 mb-6 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {TABS.map(({ id, label, icon: Icon }) => {
            const count = getTabCount(id);
            const isActive = activeTab === id;
            return (
              <button
                key={label}
                onClick={() => handleTabChange(id)}
                aria-label={`Filter by ${label}`}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium
                  whitespace-nowrap transition-all duration-200
                  ${isActive
                    ? 'bg-accent text-white shadow-sm'
                    : 'bg-white dark:bg-dark-surface text-text-secondary hover:bg-gray-100 dark:hover:bg-dark-bg border border-gray-200 dark:border-dark-border'
                  }`}
              >
                {Icon && <Icon size={14} />}
                {label}
                <span className={`ml-1 text-xs px-1.5 py-0.5 rounded-full
                  ${isActive ? 'bg-white/20' : 'bg-gray-100 dark:bg-dark-bg'}`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Action buttons */}
        {media.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 rounded-lg text-text-secondary hover:bg-gray-100 dark:hover:bg-dark-bg transition-colors"
              aria-label="Refresh gallery"
            >
              <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
            </button>
            <button
              onClick={() => { setSelectMode(!selectMode); setSelected(new Set()); }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200
                ${selectMode
                  ? 'bg-accent text-white'
                  : 'bg-white dark:bg-dark-surface text-text-secondary border border-gray-200 dark:border-dark-border hover:bg-gray-100 dark:hover:bg-dark-bg'
                }`}
              aria-label={selectMode ? 'Exit select mode' : 'Select multiple'}
            >
              {selectMode ? <X size={14} /> : <CheckSquare size={14} />}
              <span className="hidden sm:inline">{selectMode ? 'Cancel' : 'Select'}</span>
            </button>
            {!selectMode && (
              <button
                onClick={handleDownloadAll}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium
                  bg-white dark:bg-dark-surface text-text-secondary border border-gray-200 dark:border-dark-border
                  hover:bg-gray-100 dark:hover:bg-dark-bg transition-all duration-200"
                aria-label="Download all media"
              >
                <Download size={14} />
                <span className="hidden sm:inline">Download All</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Select mode bar */}
      <AnimatePresence>
        {selectMode && selected.size > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-accent/10 dark:bg-accent/20 rounded-lg px-4 py-3 mb-4 flex items-center justify-between"
          >
            <span className="text-sm font-medium text-accent">
              {selected.size} selected
            </span>
            <button
              onClick={handleBatchDownload}
              className="flex items-center gap-2 px-4 py-1.5 bg-accent text-white rounded-lg text-sm font-medium
                hover:bg-indigo-700 transition-colors"
            >
              <Download size={14} />
              Download Selected
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 dark:bg-red-500/10 text-danger text-sm px-4 py-3 rounded-lg mb-4">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Empty state */}
      {!loading && media.length === 0 && <EmptyState />}

      {/* Masonry Grid */}
      {media.length > 0 && (
        <Masonry
          breakpointCols={MASONRY_BREAKPOINTS}
          className="masonry-grid"
          columnClassName="masonry-grid-column"
        >
          {media.map((item, index) => (
            <div key={item.id} className="relative">
              {selectMode && (
                <button
                  onClick={() => toggleSelect(item.id)}
                  className="absolute top-2 left-2 z-10 w-7 h-7 rounded-md bg-white/90 dark:bg-dark-surface/90 backdrop-blur-sm
                    flex items-center justify-center shadow-sm transition-all duration-200"
                  aria-label={selected.has(item.id) ? 'Deselect' : 'Select'}
                >
                  {selected.has(item.id) ? (
                    <CheckSquare size={16} className="text-accent" />
                  ) : (
                    <Square size={16} className="text-gray-400" />
                  )}
                </button>
              )}
              <MediaCard
                item={item}
                onClick={() => !selectMode && setLightboxIndex(index)}
                onDelete={deleteMedia}
              />
            </div>
          ))}
        </Masonry>
      )}

      {/* Load More */}
      {hasMore && (
        <div className="flex justify-center mt-8">
          <button
            onClick={handleLoadMore}
            disabled={loading}
            className="flex items-center gap-2 px-6 py-2.5 bg-white dark:bg-dark-surface border border-gray-200 dark:border-dark-border
              rounded-lg text-sm font-medium text-text-secondary hover:bg-gray-50 dark:hover:bg-dark-bg
              hover:border-gray-300 transition-all duration-200
              disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Loading...
              </>
            ) : (
              'Load More'
            )}
          </button>
        </div>
      )}

      {/* Lightbox */}
      {lightboxIndex >= 0 && (
        <Lightbox
          items={media}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(-1)}
          onNavigate={setLightboxIndex}
        />
      )}
    </div>
  );
}
