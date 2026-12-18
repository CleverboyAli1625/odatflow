import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosInstance,
  type InternalAxiosRequestConfig,
} from 'axios';
import {
  getAccessToken,
  notifyUnauthorized,
  setAccessToken,
} from '../lib/authStorage';

// .env dagi VITE_API_URL orqali API bazaviy manzili
export const API_BASE_URL = String(
  import.meta.env.VITE_API_URL ?? ''
).replace(/\/+$/, '');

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

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const refreshClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let activeRefreshPromise: Promise<string> | null = null;

export async function refreshAccessToken(): Promise<string> {
  if (activeRefreshPromise) return activeRefreshPromise;

  activeRefreshPromise = (async () => {
    try {
      const res = await refreshClient.post<{ accessToken: string }>(
        '/api/auth/refresh'
      );
      const token = res.data.accessToken;
      if (!token) {
        throw new Error('Refresh token javobida accessToken topilmadi');
      }
      setAccessToken(token);
      return token;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError(error)) {
    const status = error.response?.status ?? 0;
    const payload = error.response?.data as
      | { error?: { code?: string; message?: string } | string }
      | undefined;

    if (payload?.error && typeof payload.error === 'object') {
      return new ApiError(
        payload.error.message || `So‘rovda xatolik yuz berdi (${status})`,
        status,
        payload.error.code || 'ERROR'
      );
    }

    if (typeof payload?.error === 'string') {
      return new ApiError(payload.error, status, 'ERROR');
    }

    if (error.code === 'ERR_NETWORK') {
      return new ApiError(
        'Server bilan aloqa o‘rnatilmadi. Internet yoki server holatini tekshiring.',
        0,
        'NETWORK_ERROR'
      );
    }

    return new ApiError(
      error.message || `So‘rovda xatolik yuz berdi (${status})`,
      status,
      'ERROR'
    );
  }

  return new ApiError('Kutilmagan xatolik yuz berdi', 500, 'UNKNOWN_ERROR');
}

// So'rov yuborishdan oldin Bearer access token qo'shish
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const AUTH_NO_RETRY_PATHS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
  '/api/auth/demo',
  '/api/auth/logout',
];

// 401 kelganda refresh token orqali yangilab so'rovni avtomatik qayta yuborish
apiClient.interceptors.response.use(
  (response) => response,
  async (err: AxiosError) => {
    const originalConfig = err.config as RetriableRequestConfig | undefined;
    const status = err.response?.status;
    const requestUrl = originalConfig?.url ?? '';

    const shouldSkipRefresh = AUTH_NO_RETRY_PATHS.some((path) =>
      requestUrl.includes(path)
    );

    if (
      status === 401 &&
      originalConfig &&
      !originalConfig._retry &&
      !shouldSkipRefresh
    ) {
      originalConfig._retry = true;
      try {
        const nextToken = await refreshAccessToken();
        const headers = AxiosHeaders.from(originalConfig.headers);
        headers.set('Authorization', `Bearer ${nextToken}`);
        originalConfig.headers = headers;
        return apiClient(originalConfig);
      } catch (refreshErr) {
        notifyUnauthorized();
        return Promise.reject(toApiError(refreshErr));
      }
    }

    return Promise.reject(toApiError(err));
  }
);
