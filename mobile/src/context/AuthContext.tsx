import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  clearTokens,
  getAccessToken,
  getApiBaseUrl,
  mobileApi,
  resetApiBaseUrl,
  setApiBaseUrl,
  setOnUnauthorized,
} from '../api/client';
import type { User } from '../types/habit';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  apiUrl: string;
  updateApiUrl: (nextUrl: string) => Promise<string>;
  resetApiUrl: () => Promise<string>;
  demoLogin: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  updateProfile: (input: {
    name: string;
    dailyReminderTime: string;
    remindersEnabled: boolean;
  }) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiUrl, setApiUrlState] = useState('');

  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
    });

    (async () => {
      try {
        const url = await getApiBaseUrl();
        setApiUrlState(url);
        const token = await getAccessToken();
        if (token) {
          const me = await mobileApi.getMe();
          setUser(me);
        }
      } catch {
        await clearTokens();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const updateApiUrl = useCallback(async (nextUrl: string) => {
    const saved = await setApiBaseUrl(nextUrl);
    setApiUrlState(saved);
    return saved;
  }, []);

  const resetApiUrl = useCallback(async () => {
    const def = await resetApiBaseUrl();
    setApiUrlState(def);
    return def;
  }, []);

  const demoLogin = useCallback(async () => {
    const res = await mobileApi.demoLogin();
    setUser(res.user);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await mobileApi.login({ email, password });
    setUser(res.user);
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const res = await mobileApi.register({ name, email, password });
      setUser(res.user);
    },
    []
  );

  const updateProfile = useCallback(
    async (input: {
      name: string;
      dailyReminderTime: string;
      remindersEnabled: boolean;
    }) => {
      setUser(await mobileApi.updateMe(input));
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await mobileApi.logout();
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        apiUrl,
        updateApiUrl,
        resetApiUrl,
        demoLogin,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth faqat AuthProvider ichida ishlatiladi');
  }
  return ctx;
}
