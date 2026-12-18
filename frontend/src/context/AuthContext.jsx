import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
} from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(() => getStoredUser());
  const [initializing, setInitializing] = useState(() => Boolean(getStoredToken()));

  const logout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getStoredToken()) {
      setInitializing(false);
      return null;
    }
    try {
      const profile = await authService.getCurrentUser();
      setUser(profile);
      saveAuthSession(getStoredToken(), profile);
      return profile;
    } catch {
      logout();
      return null;
    } finally {
      setInitializing(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = useCallback(async (email, password) => {
    const authData = await authService.login({ email, password });
    saveAuthSession(authData.token, authData.user);
    setToken(authData.token);
    setUser(authData.user);
    return authData;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const authData = await authService.register({ name, email, password });
    saveAuthSession(authData.token, authData.user);
    setToken(authData.token);
    setUser(authData.user);
    return authData;
  }, []);

  const updateStoredUser = useCallback((updatedUser) => {
    const currentToken = getStoredToken();
    if (currentToken) {
      saveAuthSession(currentToken, updatedUser);
    }
    setUser(updatedUser);
  }, []);

  const role = user?.roleName || null;
  const isAuthenticated = Boolean(token && user);
  const isAdmin = role === 'ADMIN' || role === 'SUPER_ADMIN';
  const isSuperAdmin = role === 'SUPER_ADMIN';

  const value = useMemo(
    () => ({
      token,
      user,
      role,
      isAuthenticated,
      isAdmin,
      isSuperAdmin,
      initializing,
      login,
      register,
      logout,
      refreshProfile,
      updateStoredUser,
    }),
    [
      token,
      user,
      role,
      isAuthenticated,
      isAdmin,
      isSuperAdmin,
      initializing,
      login,
      register,
      logout,
      refreshProfile,
      updateStoredUser,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
