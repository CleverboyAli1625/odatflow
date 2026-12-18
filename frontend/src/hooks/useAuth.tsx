import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { refreshAccessToken } from '../api/axios';
import { api } from '../api/client';
import {
  clearSessionAuth,
  hasSessionHint,
  registerUnauthorizedHandler,
  setAccessToken,
} from '../lib/authStorage';
import type { User } from '../types/habit';

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  login: (input: { email: string; password: string }) => Promise<User>;
  register: (input: {
    name: string;
    email: string;
    password: string;
  }) => Promise<User>;
  loginDemo: () => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (input: {
    name?: string;
    dailyReminderTime?: string;
    remindersEnabled?: boolean;
  }) => Promise<User>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState<boolean>(() =>
    hasSessionHint()
  );
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Axios interceptor 401 refresh muvaffaqiyatsiz bo'lsa /login ga yo'naltirish
  useEffect(() => {
    return registerUnauthorizedHandler(() => {
      setUser(null);
      queryClient.clear();
      const path = window.location.pathname;
      if (path !== '/login' && path !== '/register') {
        navigate('/login', { replace: true });
      }
    });
  }, [navigate, queryClient]);

  // Sahifa yangilanganda mavjud refresh cookie orqali sessiyani tiklash
  useEffect(() => {
    let active = true;
    if (!hasSessionHint()) {
      setIsAuthLoading(false);
      return;
    }

    (async () => {
      try {
        await refreshAccessToken();
        const me = await api.getMe();
        if (active) {
          setUser(me);
        }
      } catch {
        clearSessionAuth();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setIsAuthLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (input: { email: string; password: string }) => {
      const res = await api.login(input);
      setAccessToken(res.accessToken);
      setUser(res.user);
      queryClient.clear();
      return res.user;
    },
    [queryClient]
  );

  const register = useCallback(
    async (input: { name: string; email: string; password: string }) => {
      const res = await api.register(input);
      setAccessToken(res.accessToken);
      setUser(res.user);
      queryClient.clear();
      return res.user;
    },
    [queryClient]
  );

  const loginDemo = useCallback(async () => {
    const res = await api.demoLogin();
    setAccessToken(res.accessToken);
    setUser(res.user);
    queryClient.clear();
    return res.user;
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // ignore network error during logout cleanup
    } finally {
      clearSessionAuth();
      setUser(null);
      queryClient.clear();
      navigate('/login', { replace: true });
    }
  }, [navigate, queryClient]);

  const updateProfile = useCallback(
    async (input: {
      name?: string;
      dailyReminderTime?: string;
      remindersEnabled?: boolean;
    }) => {
      const updated = await api.updateMe(input);
      setUser(updated);
      await queryClient.invalidateQueries({ queryKey: ['reminders'] });
      return updated;
    },
    [queryClient]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAuthLoading,
      login,
      register,
      loginDemo,
      logout,
      updateProfile,
    }),
    [user, isAuthLoading, login, register, loginDemo, logout, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth AuthProvider ichida ishlatilishi kerak');
  }
  return ctx;
}
