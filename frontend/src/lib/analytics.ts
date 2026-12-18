export interface CookieConsentState {
  necessary: true;
  analytics: boolean;
  updatedAt: string;
}

const CONSENT_STORAGE_KEY = 'odatflow_cookie_consent_v1';
export const OPEN_COOKIE_SETTINGS_EVENT = 'odatflow:open-cookie-settings';

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown> | IArguments>;
    gtag?: (...args: unknown[]) => void;
    __odatflowGtmLoaded?: boolean;
    __odatflowGa4Loaded?: boolean;
  }
}

const GTM_ID = (import.meta.env.VITE_GTM_ID ?? '').trim();
const GA4_ID = (import.meta.env.VITE_GA4_ID ?? '').trim();

export function getStoredCookieConsent(): CookieConsentState | null {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookieConsentState>;
    if (typeof parsed.analytics !== 'boolean') return null;
    return {
      necessary: true,
      analytics: parsed.analytics,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function ensureGtagStub(): void {
  if (typeof window === 'undefined') return;
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer?.push(arguments);
    };
  }
}

function loadGtmScript(): void {
  if (typeof document === 'undefined' || !GTM_ID || window.__odatflowGtmLoaded) {
    return;
  }
  window.__odatflowGtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    'gtm.start': Date.now(),
    event: 'gtm.js',
  });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  document.head.appendChild(script);
}

function loadGa4Script(): void {
  if (typeof document === 'undefined' || !GA4_ID || window.__odatflowGa4Loaded) {
    return;
  }
  window.__odatflowGa4Loaded = true;
  ensureGtagStub();
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
  document.head.appendChild(script);

  window.gtag?.('js', new Date());
  window.gtag?.('config', GA4_ID, {
    send_page_view: false,
    anonymize_ip: true,
  });
}

export function applyConsentToGoogleTags(analyticsGranted: boolean): void {
  if (typeof window === 'undefined') return;
  ensureGtagStub();

  const status = analyticsGranted ? 'granted' : 'denied';
  window.gtag?.('consent', 'update', {
    analytics_storage: status,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });

  window.dataLayer?.push({
    event: 'odatflow_consent_update',
    analytics_consent: status,
  });

  if (analyticsGranted) {
    loadGtmScript();
    loadGa4Script();
  }
}

export function initAnalyticsConsent(): void {
  if (typeof window === 'undefined') return;
  ensureGtagStub();

  const stored = getStoredCookieConsent();
  const initialAnalytics = stored?.analytics ? 'granted' : 'denied';

  window.gtag?.('consent', 'default', {
    analytics_storage: initialAnalytics,
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    wait_for_update: 500,
  });

  if (stored?.analytics) {
    loadGtmScript();
    loadGa4Script();
  }
}

export function saveCookieConsent(analytics: boolean): CookieConsentState {
  const next: CookieConsentState = {
    necessary: true,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  applyConsentToGoogleTags(analytics);
  return next;
}

export function trackPageView(pathname: string, title?: string): void {
  if (typeof window === 'undefined') return;
  const consent = getStoredCookieConsent();
  if (!consent?.analytics) return;

  ensureGtagStub();
  window.dataLayer?.push({
    event: 'page_view',
    page_path: pathname,
    page_title: title ?? document.title,
  });

  if (GA4_ID) {
    window.gtag?.('event', 'page_view', {
      page_path: pathname,
      page_title: title ?? document.title,
    });
  }
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
): void {
  if (typeof window === 'undefined') return;
  const consent = getStoredCookieConsent();
  if (!consent?.analytics) return;

  ensureGtagStub();
  window.dataLayer?.push({
    event: eventName,
    ...(params ?? {}),
  });

  if (GA4_ID) {
    window.gtag?.('event', eventName, params ?? {});
  }
}

export function openCookieSettingsModal(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(OPEN_COOKIE_SETTINGS_EVENT));
}

export function getAnalyticsConfigSummary() {
  return {
    gtmConfigured: Boolean(GTM_ID),
    ga4Configured: Boolean(GA4_ID),
  };
}
