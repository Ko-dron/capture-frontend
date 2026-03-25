import { useState, useCallback, useRef } from 'react';
import api from '../services/api';

export default function useMedia() {
  const [media, setMedia] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    per_page: 20,
    total_pages: 1,
  });

  // Cache: keyed by filter type
  const cacheRef = useRef({});

  const fetchMedia = useCallback(async (page = 1, perPage = 20, type = null) => {
    const cacheKey = `${type || 'all'}_${page}_${perPage}`;

    // Return from cache if available
    if (cacheRef.current[cacheKey]) {
      const cached = cacheRef.current[cacheKey];
      setMedia(page === 1 ? cached.media : (prev) => [...prev, ...cached.media]);
      setPagination(cached.pagination);
      return cached;
    }

    setLoading(true);
    setError(null);

    try {
      const params = { page, per_page: perPage };
      if (type) params.media_type = type;

      const res = await api.get('/media', { params });
      const data = res.data;

      const result = {
        media: data.media,
        pagination: {
          total: data.total,
          page: data.page,
          per_page: data.per_page,
          total_pages: data.total_pages,
        },
      };

      // Cache the result
      cacheRef.current[cacheKey] = result;

      // For page 1, replace. For subsequent pages, append.
      if (page === 1) {
        setMedia(data.media);
      } else {
        setMedia((prev) => [...prev, ...data.media]);
      }
      setPagination(result.pagination);

      return result;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load media');
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await api.get('/media/stats');
      setStats(res.data);
      return res.data;
    } catch {
      return null;
    }
  }, []);

  const deleteMedia = useCallback(async (mediaId) => {
    try {
      await api.delete(`/media/${mediaId}`);
      // Remove from local state
      setMedia((prev) => prev.filter((m) => m.id !== mediaId));
      // Invalidate cache
      cacheRef.current = {};
      // Refresh stats
      await fetchStats();
      return true;
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to delete media');
      return false;
    }
  }, [fetchStats]);

  const clearCache = useCallback(() => {
    cacheRef.current = {};
  }, []);

  return {
    media,
    stats,
    loading,
    error,
    pagination,
    fetchMedia,
    fetchStats,
    deleteMedia,
    clearCache,
  };
}
