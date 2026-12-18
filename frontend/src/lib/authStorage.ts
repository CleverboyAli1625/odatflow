const SESSION_HINT_KEY = 'odatflow_session_hint';

let accessTokenMemory: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
  if (typeof window !== 'undefined') {
    if (token) {
      window.localStorage.setItem(SESSION_HINT_KEY, '1');
    }
  }
}

export function clearSessionAuth(): void {
  accessTokenMemory = null;
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(SESSION_HINT_KEY);
  }
}

export function hasSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
}

export function registerUnauthorizedHandler(fn: () => void): () => void {
  unauthorizedHandler = fn;
  return () => {
    if (unauthorizedHandler === fn) {
      unauthorizedHandler = null;
    }
  };
}

export function notifyUnauthorized(): void {
  clearSessionAuth();
  if (unauthorizedHandler) {
    unauthorizedHandler();
  }
}
