import { Platform } from 'react-native';
import { storage } from './storage';

const NATIVE_REFRESH_KEY = 'handygo_native_refresh_v1';
const REQUEST_TIMEOUT_MS = 12_000;

export const API_ORIGIN = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

export const API_BASE_URL = `${API_ORIGIN}/api/v1`;

export type ApiRole = 'CUSTOMER' | 'ARTISAN' | 'ADMIN';
export type OtpPurpose =
  | 'PHONE_VERIFICATION'
  | 'EMAIL_VERIFICATION'
  | 'PASSWORD_RESET'
  | 'LOGIN_OTP';

export interface ApiUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  photoUrl?: string | null;
  role: ApiRole;
  status: string;
  phoneVerifiedAt: string | null;
  emailVerifiedAt: string | null;
  createdAt: string;
  artisan?: {
    id: string;
    displayName: string;
    status: string;
    available: boolean;
  } | null;
}

export interface AuthPayload {
  accessToken: string;
  refreshToken: string;
  sessionId: string;
  user: ApiUser;
}

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, message: string, code = 'ERROR') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const isWeb = Platform.OS === 'web';

// Access token lives ONLY in memory (never in localStorage).
// On web, the long-lived refresh token lives strictly in the backend's HttpOnly cookie.
// On native iOS/Android, the refresh token is persisted via storage (Expo SecureStore adapter).
let memoryAccessToken: string | null = null;
let memoryUser: ApiUser | null = null;
let inFlightRefresh: Promise<AuthPayload | null> | null = null;

type SessionListener = () => void;
const expiredListeners = new Set<SessionListener>();

export function onSessionExpired(listener: SessionListener): () => void {
  expiredListeners.add(listener);
  return () => expiredListeners.delete(listener);
}

function notifySessionExpired() {
  for (const fn of expiredListeners) {
    try {
      fn();
    } catch {
      // ignore listener errors
    }
  }
}

export function isAuthenticated(): boolean {
  return Boolean(memoryAccessToken && memoryUser);
}

export function getAccessToken(): string | null {
  return memoryAccessToken;
}

export function getCurrentAuthUser(): ApiUser | null {
  return memoryUser;
}

async function persistAuth(payload: AuthPayload): Promise<void> {
  memoryAccessToken = payload.accessToken;
  memoryUser = payload.user;
  if (!isWeb && payload.refreshToken) {
    await storage.setItem(NATIVE_REFRESH_KEY, payload.refreshToken);
  }
}

export async function clearLocalAuth(): Promise<void> {
  memoryAccessToken = null;
  memoryUser = null;
  if (!isWeb) {
    await storage.removeItem(NATIVE_REFRESH_KEY);
  }
}

function extractMessage(body: any, fallback: string): string {
  if (!body) return fallback;
  if (Array.isArray(body.message) && body.message.length > 0) {
    return String(body.message[0]);
  }
  if (typeof body.message === 'string' && body.message.trim()) {
    return body.message;
  }
  return fallback;
}

async function rawFetch<T>(
  path: string,
  options: RequestInit & { token?: string } = {},
): Promise<T> {
  const { token, headers, ...rest } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      throw new ApiError(0, 'Request timed out. Please check your connection.', 'TIMEOUT');
    }
    throw new ApiError(
      0,
      'Cannot reach the Handygo server. Check your internet or backend server.',
      'NETWORK_ERROR',
    );
  } finally {
    clearTimeout(timeout);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      res.status,
      extractMessage(body, `Request failed (${res.status})`),
      body?.error || 'API_ERROR',
    );
  }
  return body as T;
}

/**
 * Single-flight refresh lock: prevents simultaneous 401 responses from triggering
 * competing refresh calls that would trip rotating-token reuse detection.
 */
export function refreshAccessToken(): Promise<AuthPayload | null> {
  if (inFlightRefresh) {
    return inFlightRefresh;
  }

  inFlightRefresh = (async () => {
    try {
      const nativeRefresh = isWeb ? null : await storage.getItem(NATIVE_REFRESH_KEY);
      if (!isWeb && !nativeRefresh) {
        await clearLocalAuth();
        return null;
      }

      const payload = await rawFetch<AuthPayload>('/auth/refresh', {
        method: 'POST',
        body: JSON.stringify(nativeRefresh ? { refreshToken: nativeRefresh } : {}),
      });
      await persistAuth(payload);
      return payload;
    } catch {
      await clearLocalAuth();
      return null;
    } finally {
      inFlightRefresh = null;
    }
  })();

  return inFlightRefresh;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = false, ...rest } = options;
  if (!auth) {
    return rawFetch<T>(path, rest);
  }

  if (!memoryAccessToken) {
    const refreshed = await refreshAccessToken();
    if (!refreshed) {
      notifySessionExpired();
      throw new ApiError(401, 'Please log in to continue.', 'UNAUTHORIZED');
    }
  }

  try {
    return await rawFetch<T>(path, { ...rest, token: memoryAccessToken ?? undefined });
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401) {
        const refreshed = await refreshAccessToken();
        if (refreshed?.accessToken) {
          return rawFetch<T>(path, { ...rest, token: refreshed.accessToken });
        }
        await clearLocalAuth();
        notifySessionExpired();
      } else if (err.status === 403 && /suspended|closed/i.test(err.message)) {
        // Account was suspended or closed server-side
        await clearLocalAuth();
        notifySessionExpired();
      }
    }
    throw err;
  }
}

export const authApi = {
  async register(data: {
    fullName: string;
    phone?: string;
    email?: string;
    password: string;
    role: 'CUSTOMER' | 'ARTISAN';
  }): Promise<AuthPayload> {
    const payload = await apiRequest<AuthPayload>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        deviceType: isWeb ? 'web' : Platform.OS,
      }),
    });
    await persistAuth(payload);
    return payload;
  },

  async login(data: { identifier: string; password: string }): Promise<AuthPayload> {
    const payload = await apiRequest<AuthPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        deviceType: isWeb ? 'web' : Platform.OS,
      }),
    });
    await persistAuth(payload);
    return payload;
  },

  async requestOtp(data: {
    identifier: string;
    purpose?: OtpPurpose;
  }): Promise<{
    sent: boolean;
    message: string;
    purpose?: OtpPurpose;
    expiresInSeconds?: number;
    devCode?: string;
  }> {
    return apiRequest('/auth/otp/request', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async verifyOtp(data: {
    identifier: string;
    code: string;
    purpose?: OtpPurpose;
  }): Promise<{ verified: boolean } & AuthPayload> {
    const payload = await apiRequest<{ verified: boolean } & AuthPayload>('/auth/otp/verify', {
      method: 'POST',
      body: JSON.stringify({
        ...data,
        deviceType: isWeb ? 'web' : Platform.OS,
      }),
    });
    await persistAuth(payload);
    return payload;
  },

  async forgotPassword(identifier: string): Promise<{
    sent: boolean;
    message: string;
    devCode?: string;
  }> {
    return apiRequest('/auth/password/forgot', {
      method: 'POST',
      body: JSON.stringify({ identifier }),
    });
  },

  async resetPassword(data: {
    identifier: string;
    code: string;
    newPassword: string;
  }): Promise<{ reset: boolean; message: string }> {
    return apiRequest('/auth/password/reset', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },

  async me(): Promise<{ user: ApiUser }> {
    return apiRequest<{ user: ApiUser }>('/auth/me', { auth: true });
  },

  async restoreSession(): Promise<ApiUser | null> {
    // On web, browser automatically sends HttpOnly refresh cookie; on native, uses stored token.
    const refreshed = await refreshAccessToken();
    if (!refreshed) return null;
    try {
      const { user } = await this.me();
      memoryUser = user;
      return user;
    } catch {
      await clearLocalAuth();
      return null;
    }
  },

  async logout(): Promise<void> {
    const nativeRefresh = isWeb ? null : await storage.getItem(NATIVE_REFRESH_KEY);
    try {
      await rawFetch('/auth/logout', {
        method: 'POST',
        body: JSON.stringify(nativeRefresh ? { refreshToken: nativeRefresh } : {}),
      });
    } catch {
      // Always clear local state even if offline
    } finally {
      await clearLocalAuth();
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await apiRequest('/auth/logout-all', { method: 'POST', auth: true });
    } finally {
      await clearLocalAuth();
    }
  },
};
