import { useState } from 'react';
import { Play } from 'lucide-react';

// Image tile with a peach shimmer until loaded, then a short fade-in.
export default function Thumb({ item, className = '', imgClassName = '', alt = '', develop = false }) {
  const [loaded, setLoaded] = useState(false);
  const src = item.thumbnail_url || item.url;
  return (
    <div className={`relative overflow-hidden bg-peach ${loaded ? '' : 'skeleton'} ${className}`}>
      {item.media_type === 'video' && !item.thumbnail_url ? (
        <video src={item.url} muted playsInline preload="metadata" onLoadedData={() => setLoaded(true)}
          className={`w-full h-full object-cover ${imgClassName}`} />
      ) : (
        <img src={src} alt={alt} loading="lazy" decoding="async" draggable={false} onLoad={() => setLoaded(true)}
          className={`w-full h-full object-cover transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${develop && loaded ? 'animate-develop' : ''} ${imgClassName}`} />
      )}
      {item.media_type === 'video' && (
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-night/70 text-white font-mono text-[11px]">
          <Play size={10} fill="currentColor" aria-hidden="true" />
          {item.duration ? `0:${String(Math.round(item.duration)).padStart(2, '0')}` : 'Video'}
        </span>
      )}
    </div>
  );
}
