import { auth } from '../lib/firebase';

const ADMIN_TOKEN_STORAGE_KEY = 'bitecraft.v1.adminToken';

function readStoredBearerToken(): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
    return raw && raw.startsWith('bc.') ? raw : null;
  } catch {
    return null;
  }
}

let inMemoryBearerToken: string | null = readStoredBearerToken();

export function setMemoryBearerToken(token: string | null) {
  inMemoryBearerToken = token;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      if (token) {
        window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      }
    }
  } catch {
    // Ignore storage quota/access restrictions
  }
}

export function getMemoryBearerToken(): string | null {
  return inMemoryBearerToken;
}

export function getOrCreateGuestToken(): string {
  const key = 'bitecraft.v1.guestToken';
  let tok = localStorage.getItem(key);
  if (!tok || !/^[a-zA-Z0-9_-]{8,64}$/.test(tok)) {
    tok = `guest_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(key, tok);
  }
  return tok;
}

export interface ApiRequestOptions extends RequestInit {
  timeoutMs?: number;
}

export class ApiClientError extends Error {
  status?: number;
  isTimeout: boolean;
  isNetworkError: boolean;

  constructor(message: string, opts?: { status?: number; isTimeout?: boolean; isNetworkError?: boolean }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = opts?.status;
    this.isTimeout = Boolean(opts?.isTimeout);
    this.isNetworkError = Boolean(opts?.isNetworkError);
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { timeoutMs = 25_000, signal: externalSignal, ...fetchOptions } = options;
  const headers = new Headers(fetchOptions.headers || {});
  if (!headers.has('Content-Type') && fetchOptions.body && !(fetchOptions.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Guest-Token', getOrCreateGuestToken());

  if (inMemoryBearerToken) {
    headers.set('Authorization', `Bearer ${inMemoryBearerToken}`);
  } else if (auth.currentUser) {
    try {
      const idToken = await Promise.race([
        auth.currentUser.getIdToken(),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 2500)),
      ]);
      if (idToken) headers.set('Authorization', `Bearer ${idToken}`);
    } catch {
      // Proceed without Firebase token if unavailable
    }
  }

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      clearTimeout(timer);
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  try {
    const res = await fetch(path, { ...fetchOptions, headers, signal: controller.signal });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok) {
      let message = `Request failed (${res.status})`;
      if (contentType.includes('application/json')) {
        const errJson = await res.json().catch(() => null);
        if (errJson?.error) message = errJson.error;
      }
      throw new ApiClientError(message, { status: res.status });
    }
    if (contentType.includes('application/json')) {
      return (await res.json()) as T;
    }
    return (await res.text()) as unknown as T;
  } catch (err) {
    if (err instanceof ApiClientError) throw err;
    if (timedOut || (err instanceof DOMException && err.name === 'AbortError')) {
      throw new ApiClientError(`Request timed out after ${Math.round(timeoutMs / 1000)}s`, {
        isTimeout: true,
      });
    }
    throw new ApiClientError(err instanceof Error ? err.message : 'Network request failed', {
      isNetworkError: true,
    });
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}
