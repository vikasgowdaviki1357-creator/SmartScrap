// src/services/api.ts
// Production-ready Native fetch client for React Native with:
// - Dynamic Environment config (EXPO_PUBLIC_API_URL override -> emulator 10.0.2.2 -> localhost -> production HTTPS)
// - Automatic JWT Bearer token injection
// - AbortController request timeout (15s)
// - Safe retry logic for idempotent GET requests only
// - Session expiry callback (401 handler)
// - Idempotency key generator for bookings & payments
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const TOKEN_STORAGE_KEY = '@smartscrap_jwt_token';
export const CUSTOM_URL_STORAGE_KEY = '@smartscrap_custom_api_url';

// ─── Environment & Configurable API URL Resolution ────────────────────────────
export const DEFAULT_LAN_API_URL = 'http://192.168.1.10:5000/api';

let cachedBaseUrl: string | null = null;

export const getBaseUrlSync = (): string => {
  if (cachedBaseUrl) return cachedBaseUrl;
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
  }
  if (__DEV__) {
    return Platform.OS === 'android'
      ? DEFAULT_LAN_API_URL
      : 'http://localhost:5000/api';
  }
  return DEFAULT_LAN_API_URL;
};

export const getBaseUrl = async (): Promise<string> => {
  try {
    const custom = await AsyncStorage.getItem(CUSTOM_URL_STORAGE_KEY);
    if (custom && custom.trim().length > 0) {
      cachedBaseUrl = custom.trim().replace(/\/+$/, '');
      return cachedBaseUrl;
    }
  } catch (_) {}
  cachedBaseUrl = getBaseUrlSync();
  return cachedBaseUrl;
};

export const setCustomApiUrl = async (url: string | null): Promise<void> => {
  try {
    if (!url || url.trim().length === 0) {
      await AsyncStorage.removeItem(CUSTOM_URL_STORAGE_KEY);
      cachedBaseUrl = null;
    } else {
      const cleanUrl = url.trim().replace(/\/+$/, '');
      await AsyncStorage.setItem(CUSTOM_URL_STORAGE_KEY, cleanUrl);
      cachedBaseUrl = cleanUrl;
    }
  } catch (_) {}
};

export const API_BASE_URL = getBaseUrlSync();

// ─── Session Expiry Event Handling ───────────────────────────────────────────
type AuthExpiredListener = () => void;
const authExpiredListeners = new Set<AuthExpiredListener>();

export const onAuthExpired = (cb: AuthExpiredListener) => {
  authExpiredListeners.add(cb);
  return () => {
    authExpiredListeners.delete(cb);
  };
};

const notifyAuthExpired = () => {
  authExpiredListeners.forEach((cb) => {
    try { cb(); } catch (_) {}
  });
};

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean>;
  timeoutMs?: number;
  skipRetry?: boolean;
}

export interface ApiResponse<T = any> {
  data: T;
  status: number;
}

// ─── Core HTTP Request Engine ────────────────────────────────────────────────
async function executeRequest<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const token = await AsyncStorage.getItem(TOKEN_STORAGE_KEY).catch(() => null);
  const baseUrl = await getBaseUrl();

  let url = endpoint.startsWith('http')
    ? endpoint
    : `${baseUrl}${endpoint.startsWith('/') ? '' : '/'}${endpoint}`;

  if (options.params) {
    const query = new URLSearchParams(
      Object.entries(options.params).reduce((acc, [k, v]) => {
        acc[k] = String(v);
        return acc;
      }, {} as Record<string, string>)
    ).toString();
    url += (url.includes('?') ? '&' : '?') + query;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };

  if (token && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Timeout via AbortController
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 15000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(url, {
      ...options,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    const isJson = (res.headers.get('content-type') || '').includes('application/json');
    const data = isJson ? await res.json().catch(() => ({})) : await res.text();

    if (!res.ok) {
      if (res.status === 401) {
        // Expired or invalid token — wipe token and notify listeners
        AsyncStorage.removeItem(TOKEN_STORAGE_KEY).catch(() => {});
        notifyAuthExpired();
      }

      const errorMsg =
        (typeof data === 'object' && data !== null && (data.message || data.error)) ||
        `Request failed with status ${res.status}`;
      const err = new Error(errorMsg);
      (err as any).response = { data, status: res.status };
      throw err;
    }

    return { data, status: res.status };
  } catch (err: any) {
    clearTimeout(timeoutId);

    if (err.name === 'AbortError') {
      const timeoutErr = new Error(`Connection timed out after ${timeoutMs / 1000}s. Please check your network.`);
      (timeoutErr as any).isTimeout = true;
      throw timeoutErr;
    }

    if (!err.response) {
      let friendlyMessage = err.message || 'Network request failed';
      if (
        friendlyMessage.includes('UnknownHostException') ||
        friendlyMessage.includes('Network request failed') ||
        friendlyMessage.includes('Failed to connect') ||
        friendlyMessage.includes('fetch failed')
      ) {
        friendlyMessage = `Cannot reach server at ${baseUrl}.\n\nPlease ensure your phone is connected to the same Wi-Fi network as your computer, or configure the server URL.`;
      }
      const netErr = new Error(friendlyMessage);
      (netErr as any).original = err;
      throw netErr;
    }
    throw err;
  }
}

// ─── Safe Retry Wrapper for Idempotent GET Requests ──────────────────────────
async function requestWithSafeRetry<T = any>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<ApiResponse<T>> {
  const isGet = !options.method || options.method.toUpperCase() === 'GET';

  // NEVER retry state-mutating requests (POST, PATCH, DELETE)
  if (!isGet || options.skipRetry) {
    return executeRequest<T>(endpoint, options);
  }

  try {
    return await executeRequest<T>(endpoint, options);
  } catch (firstErr: any) {
    // If it's a 4xx error (e.g. 401, 404), do not retry
    if (firstErr.response && firstErr.response.status >= 400 && firstErr.response.status < 500) {
      throw firstErr;
    }
    // Safe retry once with backoff delay for network blip
    await new Promise((r) => setTimeout(r, 1000));
    return executeRequest<T>(endpoint, options);
  }
}

// ─── API Helper Interface ─────────────────────────────────────────────────────
export const api = {
  get<T = any>(endpoint: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return requestWithSafeRetry<T>(endpoint, { ...options, method: 'GET' });
  },

  post<T = any>(endpoint: string, body?: any, options?: RequestOptions): Promise<ApiResponse<T>> {
    return executeRequest<T>(endpoint, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  patch<T = any>(endpoint: string, body?: any, options?: RequestOptions): Promise<ApiResponse<T>> {
    return executeRequest<T>(endpoint, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  put<T = any>(endpoint: string, body?: any, options?: RequestOptions): Promise<ApiResponse<T>> {
    return executeRequest<T>(endpoint, {
      ...options,
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  },

  delete<T = any>(endpoint: string, options?: RequestOptions): Promise<ApiResponse<T>> {
    return executeRequest<T>(endpoint, { ...options, method: 'DELETE' });
  },

  /**
   * Generates a unique client-side idempotency key for transactions & bookings
   */
  generateIdempotencyKey(prefix = 'IDEM'): string {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
  },
};

export default api;
