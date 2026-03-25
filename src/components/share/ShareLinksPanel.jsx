import { useState, useEffect, useCallback } from 'react';
import {
  Link2,
  Plus,
  Copy,
  Check,
  Clock,
  Eye,
  XCircle,
  ExternalLink,
  Loader2,
  AlertCircle,
  Sparkles,
  Share2,
} from 'lucide-react';
import api from '../../services/api';

function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function timeUntil(dateStr) {
  const diff = new Date(dateStr) - new Date();
  if (diff <= 0) return 'Expired';
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}

function LinkCard({ link, onDeactivate }) {
  const [copied, setCopied] = useState(false);
  const [deactivating, setDeactivating] = useState(false);
  const isExpired = link.is_expired;
  const isActive = link.is_active && !isExpired;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      const input = document.createElement('input');
      input.value = link.url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDeactivate = async () => {
    setDeactivating(true);
    await onDeactivate(link.id);
    setDeactivating(false);
  };

  return (
    <div className={`bg-white rounded-xl border transition-all duration-200 ${
      isActive
        ? 'border-gray-200 shadow-sm hover:shadow-md'
        : 'border-gray-100 opacity-60'
    }`}>
      <div className="p-4">
        {/* Status badge */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {isActive ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-600">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                Active
              </span>
            ) : isExpired ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500">
                <Clock size={10} />
                Expired
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-500">
                <XCircle size={10} />
                Deactivated
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 text-xs text-text-secondary">
            <Eye size={12} />
            {link.view_count} {link.view_count === 1 ? 'view' : 'views'}
          </div>
        </div>

        {/* URL */}
        <div className="flex items-center gap-2 mb-3">
          <div className="flex-1 bg-gray-50 rounded-lg px-3 py-2 font-mono text-xs text-text-secondary truncate">
            {link.url}
          </div>
          <button
            onClick={handleCopy}
            disabled={!isActive}
            className={`shrink-0 w-9 h-9 rounded-lg flex items-center justify-center transition-all duration-200
              ${copied
                ? 'bg-green-50 text-green-600'
                : 'bg-gray-100 text-gray-500 hover:bg-accent/10 hover:text-accent'
              }
              disabled:opacity-40 disabled:cursor-not-allowed`}
            title={copied ? 'Copied!' : 'Copy link'}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
          </button>
          {isActive && (
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="shrink-0 w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center
                text-gray-500 hover:bg-accent/10 hover:text-accent transition-all duration-200"
              title="Open link"
            >
              <ExternalLink size={16} />
            </a>
          )}
        </div>

        {/* Meta row */}
        <div className="flex items-center justify-between text-xs text-text-secondary">
          <div className="flex items-center gap-3">
            <span>Created {formatDate(link.created_at)}</span>
            {isActive && (
              <span className="text-accent font-medium">
                {timeUntil(link.expires_at)}
              </span>
            )}
          </div>
          {isActive && (
            <button
              onClick={handleDeactivate}
              disabled={deactivating}
              className="text-red-400 hover:text-red-600 font-medium transition-colors
                disabled:opacity-50"
            >
              {deactivating ? 'Deactivating...' : 'Deactivate'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function NewLinkSuccess({ link, onDismiss }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="bg-gradient-to-r from-accent to-indigo-600 rounded-xl p-5 mb-6 text-white animate-slide-up">
      <div className="flex items-start gap-3 mb-4">
        <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
          <Sparkles size={20} />
        </div>
        <div>
          <h3 className="font-semibold text-lg">Share link created!</h3>
          <p className="text-indigo-100 text-sm mt-0.5">
            This link will expire in 24 hours. Share it with anyone you'd like to view your gallery.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <div className="flex-1 bg-white/15 backdrop-blur-sm rounded-lg px-3 py-2.5 font-mono text-sm truncate">
          {link.url}
        </div>
        <button
          onClick={handleCopy}
          className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all duration-200
            ${copied
              ? 'bg-green-400 text-white'
              : 'bg-white text-accent hover:bg-white/90'
            }`}
        >
          {copied ? (
            <>
              <Check size={16} />
              Copied!
            </>
          ) : (
            <>
              <Copy size={16} />
              Copy Link
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default function ShareLinksPanel() {
  const [links, setLinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState(null);
  const [newLink, setNewLink] = useState(null);

  const fetchLinks = useCallback(async () => {
    try {
      const res = await api.get('/share/links');
      setLinks(res.data);
    } catch {
      setError('Failed to load share links');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLinks();
  }, [fetchLinks]);

  const handleCreate = async () => {
    setCreating(true);
    setError(null);
    try {
      const res = await api.post('/share/create');
      setNewLink(res.data);
      await fetchLinks();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to create share link');
    } finally {
      setCreating(false);
    }
  };

  const handleDeactivate = async (linkId) => {
    try {
      await api.delete(`/share/${linkId}`);
      await fetchLinks();
    } catch {
      setError('Failed to deactivate link');
    }
  };

  if (loading) {
    return (
      <div className="animate-slide-up space-y-4">
        <div className="h-12 bg-gray-200 rounded-lg animate-shimmer" />
        {[1, 2].map((i) => (
          <div key={i} className="h-32 bg-gray-200 rounded-xl animate-shimmer" />
        ))}
      </div>
    );
  }

  const activeLinks = links.filter((l) => l.is_active && !l.is_expired);
  const inactiveLinks = links.filter((l) => !l.is_active || l.is_expired);

  return (
    <div className="animate-slide-up">
      {/* Generate button */}
      <button
        onClick={handleCreate}
        disabled={creating}
        className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-accent text-white
          rounded-xl font-medium text-sm shadow-sm hover:bg-accent/90
          transition-all duration-200 mb-6
          disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {creating ? (
          <>
            <Loader2 size={18} className="animate-spin" />
            Generating...
          </>
        ) : (
          <>
            <Plus size={18} />
            Generate Share Link
          </>
        )}
      </button>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2 bg-red-50 text-danger text-sm px-4 py-3 rounded-lg mb-4">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* New link success banner */}
      {newLink && (
        <NewLinkSuccess link={newLink} onDismiss={() => setNewLink(null)} />
      )}

      {/* Active links */}
      {activeLinks.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2">
            <Link2 size={14} className="text-accent" />
            Active Links ({activeLinks.length})
          </h3>
          <div className="space-y-3">
            {activeLinks.map((link) => (
              <LinkCard key={link.id} link={link} onDeactivate={handleDeactivate} />
            ))}
          </div>
        </div>
      )}

      {/* Inactive / expired links */}
      {inactiveLinks.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-text-secondary mb-3 flex items-center gap-2">
            <Clock size={14} />
            Expired / Deactivated ({inactiveLinks.length})
          </h3>
          <div className="space-y-3">
            {inactiveLinks.map((link) => (
              <LinkCard key={link.id} link={link} onDeactivate={handleDeactivate} />
            ))}
          </div>
        </div>
      )}

      {/* Empty state */}
      {links.length === 0 && (
        <div className="text-center py-12">
          <div className="w-16 h-16 bg-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Share2 size={28} className="text-accent" />
          </div>
          <h3 className="text-lg font-semibold text-primary mb-2">No share links yet</h3>
          <p className="text-text-secondary text-sm max-w-sm mx-auto">
            Generate a share link to let others view your event gallery. Links expire after 24 hours for security.
          </p>
        </div>
      )}
    </div>
  );
}
