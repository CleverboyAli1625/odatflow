import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, {
  AxiosError,
  AxiosHeaders,
  type InternalAxiosRequestConfig,
} from 'axios';
import { Platform } from 'react-native';
import type {
  AuthResponse,
  CheckIn,
  CheckInStatus,
  Habit,
  HabitCategory,
  HabitFrequency,
  HabitStatsResponse,
  HabitWithCheckIns,
  Reminder,
  ReminderPreference,
  StatsSummaryResponse,
  User,
} from '../types/habit';

const ACCESS_TOKEN_KEY = 'odatflow_mobile_access_token';
const REFRESH_TOKEN_KEY = 'odatflow_mobile_refresh_token';
const API_URL_KEY = 'odatflow_mobile_api_url';

export function normalizeApiUrl(rawUrl: string): string {
  let cleaned = rawUrl.trim();
  if (!cleaned) return '';
  if (!/^https?:\/\//i.test(cleaned)) {
    const isLocal = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(
      cleaned
    );
    cleaned = `${isLocal ? 'http' : 'https'}://${cleaned}`;
  }
  return cleaned
    .replace(/\/+$/, '')
    .replace(/\/api(?:\/health)?$/i, '');
}

export function getDefaultApiUrl(): string {
  const envUrl = process.env.EXPO_PUBLIC_API_URL;
  if (envUrl && envUrl.trim().length > 0) {
    return normalizeApiUrl(envUrl);
  }
  return Platform.OS === 'android'
    ? 'http://10.0.2.2:4000'
    : 'http://localhost:4000';
}

function getPrivateIpv4Host(value: string): number[] | null {
  const host = value.match(/^https?:\/\/([^/:]+)/i)?.[1];
  if (!host) return null;
  const octets = host.split('.').map(Number);
  if (
    octets.length !== 4 ||
    octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)
  ) {
    return null;
  }
  const isPrivate =
    octets[0] === 10 ||
    (octets[0] === 172 && octets[1] >= 16 && octets[1] <= 31) ||
    (octets[0] === 192 && octets[1] === 168);
  return isPrivate ? octets : null;
}

let currentBaseUrl = getDefaultApiUrl();
let unauthorizedHandler: (() => void) | null = null;
let refreshPromise: Promise<string | null> | null = null;

export function setOnUnauthorized(cb: () => void) {
  unauthorizedHandler = cb;
}

export async function getApiBaseUrl(): Promise<string> {
  const stored = await AsyncStorage.getItem(API_URL_KEY);
  if (stored && stored.trim().length > 0) {
    const savedUrl = stored.trim().replace(/\/+$/, '');
    const savedHost = getPrivateIpv4Host(savedUrl);
    const defaultHost = getPrivateIpv4Host(getDefaultApiUrl());
    const savedLanAddressIsStale =
      savedHost &&
      defaultHost &&
      savedHost.slice(0, 3).every((octet, index) => octet === defaultHost[index]) &&
      savedHost[3] !== defaultHost[3];

    if (savedLanAddressIsStale) {
      currentBaseUrl = getDefaultApiUrl();
      await AsyncStorage.setItem(API_URL_KEY, currentBaseUrl);
    } else {
      currentBaseUrl = savedUrl;
    }
  }
  return currentBaseUrl;
}

export async function setApiBaseUrl(url: string): Promise<string> {
  const normalized = normalizeApiUrl(url) || getDefaultApiUrl();
  currentBaseUrl = normalized;
  await AsyncStorage.setItem(API_URL_KEY, normalized);
  return normalized;
}

export async function resetApiBaseUrl(): Promise<string> {
  await AsyncStorage.removeItem(API_URL_KEY);
  currentBaseUrl = getDefaultApiUrl();
  return currentBaseUrl;
}

export async function checkServerHealth(urlOverride?: string): Promise<{
  ok: boolean;
  timezone?: string;
  today?: string;
}> {
  const target =
    (urlOverride ? normalizeApiUrl(urlOverride) : '') || (await getApiBaseUrl());
  const { data } = await axios.get(`${target}/api/health`, { timeout: 12000 });
  return data;
}

export async function saveTokens(accessToken: string, refreshToken: string) {
  await AsyncStorage.multiSet([
    [ACCESS_TOKEN_KEY, accessToken],
    [REFRESH_TOKEN_KEY, refreshToken],
  ]);
}

export async function clearTokens() {
  await AsyncStorage.multiRemove([ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY]);
}

export async function getAccessToken(): Promise<string | null> {
  return AsyncStorage.getItem(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return AsyncStorage.getItem(REFRESH_TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status: number, code = 'ERROR') {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

const AUTH_NO_RETRY = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/demo',
  '/api/auth/refresh',
  '/api/auth/logout',
];

export const apiClient = axios.create({
  timeout: 35000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  config.baseURL = await getApiBaseUrl();
  const token = await getAccessToken();
  if (token) {
    const headers = AxiosHeaders.from(config.headers);
    headers.set('Authorization', `Bearer ${token}`);
    config.headers = headers;
  }
  return config;
});

async function refreshTokensFlow(): Promise<string | null> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) return null;

  try {
    const baseURL = await getApiBaseUrl();
    const { data } = await axios.post<AuthResponse>(
      `${baseURL}/api/auth/refresh`,
      { refreshToken },
      { timeout: 10000, headers: { 'Content-Type': 'application/json' } }
    );
    await saveTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    await clearTokens();
    return null;
  }
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ error?: { code?: string; message?: string } }>) => {
    const original = error.config as RetriableConfig | undefined;
    const status = error.response?.status ?? 0;
    const url = original?.url ?? '';

    const isNoRetry = AUTH_NO_RETRY.some((path) => url.includes(path));

    if (status === 401 && original && !original._retry && !isNoRetry) {
      original._retry = true;
      if (!refreshPromise) {
        refreshPromise = refreshTokensFlow().finally(() => {
          refreshPromise = null;
        });
      }
      const nextToken = await refreshPromise;
      if (nextToken) {
        const headers = AxiosHeaders.from(original.headers);
        headers.set('Authorization', `Bearer ${nextToken}`);
        original.headers = headers;
        return apiClient(original);
      }
      unauthorizedHandler?.();
    }

    const payload = error.response?.data?.error;
    const message =
      payload?.message ||
      (status === 0
        ? 'Serverga ulanib bo‘lmadi. API manzilini va internetni tekshiring.'
        : 'So‘rovni bajarishda xatolik yuz berdi');
    return Promise.reject(new ApiError(message, status, payload?.code ?? 'ERROR'));
  }
);

export const mobileApi = {
  // Auth
  demoLogin: async () => {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/demo');
    await saveTokens(data.accessToken, data.refreshToken);
    return data;
  },
  login: async (body: { email: string; password: string }) => {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/login', body);
    await saveTokens(data.accessToken, data.refreshToken);
    return data;
  },
  register: async (body: { name: string; email: string; password: string }) => {
    const { data } = await apiClient.post<AuthResponse>('/api/auth/register', body);
    await saveTokens(data.accessToken, data.refreshToken);
    return data;
  },
  logout: async () => {
    const refreshToken = await getRefreshToken();
    try {
      await apiClient.post('/api/auth/logout', { refreshToken });
    } finally {
      await clearTokens();
    }
  },
  getMe: async () => {
    const { data } = await apiClient.get<{ user: User }>('/api/auth/me');
    return data.user;
  },
  updateMe: async (body: {
    name?: string;
    dailyReminderTime?: string;
    remindersEnabled?: boolean;
  }) => {
    const { data } = await apiClient.put<{ user: User }>('/api/auth/me', body);
    return data.user;
  },

  // Habit CRUD
  getHabits: async (includeArchived = false) => {
    const { data } = await apiClient.get<{ habits: Habit[] }>('/api/habits', {
      params: { includeArchived: includeArchived ? 'true' : 'false' },
    });
    return data.habits;
  },
  getHabit: async (id: number) => {
    const { data } = await apiClient.get<{ habit: HabitWithCheckIns }>(
      `/api/habits/${id}`
    );
    return data.habit;
  },
  createHabit: async (body: {
    name: string;
    description?: string | null;
    color?: string;
    category?: HabitCategory;
    frequency?: HabitFrequency;
    targetPerWeek?: number;
    reminderTime?: string;
  }) => {
    const { data } = await apiClient.post<{ habit: Habit }>('/api/habits', body);
    return data.habit;
  },
  updateHabit: async (
    id: number,
    body: Partial<{
      name: string;
      description: string | null;
      color: string;
      category: HabitCategory;
      frequency: HabitFrequency;
      targetPerWeek: number;
      reminderTime: string;
      archived: boolean;
    }>
  ) => {
    const { data } = await apiClient.put<{ habit: Habit }>(
      `/api/habits/${id}`,
      body
    );
    return data.habit;
  },
  deleteHabit: async (id: number) => {
    const { data } = await apiClient.delete<{ deleted: boolean; id: number }>(
      `/api/habits/${id}`
    );
    return data;
  },

  // CheckIn CRUD
  createCheckIn: async (
    habitId: number,
    body: {
      date?: string;
      status?: CheckInStatus;
      note?: string | null;
      mood?: number | null;
    } = {}
  ) => {
    const { data } = await apiClient.post<{ checkIn: CheckIn }>(
      `/api/habits/${habitId}/checkins`,
      body
    );
    return data.checkIn;
  },
  deleteCheckIn: async (checkInId: number) => {
    const { data } = await apiClient.delete<{ deleted: boolean; id: number }>(
      `/api/checkins/${checkInId}`
    );
    return data;
  },

  // Statistika
  getHabitStats: async (habitId: number) => {
    const { data } = await apiClient.get<HabitStatsResponse>(
      `/api/habits/${habitId}/stats`
    );
    return data;
  },
  getSummaryStats: async () => {
    const { data } = await apiClient.get<StatsSummaryResponse>(
      '/api/stats/summary'
    );
    return data;
  },

  // Kunlik eslatmalar
  getReminders: async () => {
    const { data } = await apiClient.get<{
      reminders: Reminder[];
      preferences: ReminderPreference;
    }>('/api/reminders');
    return data;
  },
  checkDueReminders: async () => {
    const { data } = await apiClient.post<{
      createdCount: number;
      reminders: Reminder[];
    }>('/api/reminders/check-due');
    return data;
  },
  markReminderRead: async (id: number) => {
    const { data } = await apiClient.patch<{ ok: boolean; id: number }>(
      `/api/reminders/${id}/read`
    );
    return data;
  },
  markAllRemindersRead: async () => {
    const { data } = await apiClient.post<{ ok: boolean }>(
      '/api/reminders/read-all'
    );
    return data;
  },
  sendTestReminder: async () => {
    const { data } = await apiClient.post<{ reminder: Reminder }>(
      '/api/reminders/test',
      {}
    );
    return data.reminder;
  },
};
