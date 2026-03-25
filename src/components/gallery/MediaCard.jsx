import { useState } from 'react';
import { Play, Download, Trash2, Image, Video } from 'lucide-react';

function getDownloadUrl(url) {
  if (!url || !url.includes('cloudinary')) return url;
  // Insert fl_attachment flag for forced download
  return url.replace('/upload/', '/upload/fl_attachment/');
}

export default function MediaCard({ item, onClick, onDelete }) {
  const [loaded, setLoaded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const isVideo = item.media_type === 'video';
  const thumbnailSrc = item.thumbnail_url || item.cloudinary_url;

  const handleDownload = (e) => {
    e.stopPropagation();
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

  const handleDelete = (e) => {
    e.stopPropagation();
    if (!confirming) {
      setConfirming(true);
      setTimeout(() => setConfirming(false), 3000);
      return;
    }
    onDelete?.(item.id);
    setConfirming(false);
  };

  return (
    <div
      onClick={() => onClick(item)}
      className="group relative rounded-xl overflow-hidden cursor-pointer
        transition-all duration-300 ease-out
        hover:scale-[1.02] hover:shadow-elevated"
    >
      {/* Skeleton shimmer while loading */}
      {!loaded && (
        <div className="absolute inset-0 bg-gray-200 animate-shimmer" />
      )}

      {/* Thumbnail */}
      <img
        src={thumbnailSrc}
        alt=""
        loading="lazy"
        onLoad={() => setLoaded(true)}
        className={`w-full block transition-opacity duration-300 ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent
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

      {/* Type badge — bottom left */}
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

      {/* Action buttons — bottom right, visible on hover */}
      <div className="absolute bottom-2 right-2 flex items-center gap-1.5
        opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0
        transition-all duration-300">
        <button
          onClick={handleDelete}
          className={`w-8 h-8 backdrop-blur-md rounded-lg flex items-center justify-center
            transition-all duration-200 shadow-sm
            ${confirming
              ? 'bg-red-500 hover:bg-red-600'
              : 'bg-white/90 hover:bg-white'
            }`}
          title={confirming ? 'Click again to confirm' : 'Delete'}
        >
          <Trash2 size={14} className={confirming ? 'text-white' : 'text-red-500'} />
        </button>
        <button
          onClick={handleDownload}
          className="w-8 h-8 bg-white/90 backdrop-blur-md rounded-lg
            flex items-center justify-center
            transition-all duration-200
            hover:bg-white shadow-sm"
          title="Download"
        >
          <Download size={14} className="text-gray-700" />
        </button>
      </div>
    </div>
  );
}
