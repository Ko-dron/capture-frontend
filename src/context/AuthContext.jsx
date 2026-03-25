import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api, { setTokenAccessor, setTokenRefreshFailedHandler } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const tokenRef = useRef(null);

  // Keep ref in sync so the api interceptor always has the latest token
  useEffect(() => {
    tokenRef.current = accessToken;
    setTokenAccessor(() => tokenRef.current);
  }, [accessToken]);

  const fetchUser = useCallback(async (token) => {
    try {
      const res = await api.get('/auth/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUser(res.data);
    } catch {
      setUser(null);
      setAccessToken(null);
    }
  }, []);

  const login = useCallback(async (username, password) => {
    const res = await api.post('/auth/login', { username, password });
    const { access_token } = res.data;
    setAccessToken(access_token);
    tokenRef.current = access_token;
    await fetchUser(access_token);
    return res.data;
  }, [fetchUser]);

  const register = useCallback(async (data) => {
    const res = await api.post('/auth/register', data);
    const { access_token } = res.data;
    setAccessToken(access_token);
    tokenRef.current = access_token;
    await fetchUser(access_token);
    return res.data;
  }, [fetchUser]);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore errors on logout
    }
    setUser(null);
    setAccessToken(null);
    tokenRef.current = null;
  }, []);

  // On app load, try silent refresh
  useEffect(() => {
    let cancelled = false;

    async function tryRefresh() {
      try {
        const res = await api.post('/auth/refresh');
        if (cancelled) return;
        const { access_token } = res.data;
        setAccessToken(access_token);
        tokenRef.current = access_token;
        await fetchUser(access_token);
      } catch {
        // No valid session
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    tryRefresh();
    return () => { cancelled = true; };
  }, [fetchUser]);

  // When refresh fails globally, clear state
  useEffect(() => {
    setTokenRefreshFailedHandler(() => {
      setUser(null);
      setAccessToken(null);
      tokenRef.current = null;
    });
  }, []);

  const value = {
    user,
    accessToken,
    isAuthenticated: !!user && !!accessToken,
    isLoading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
