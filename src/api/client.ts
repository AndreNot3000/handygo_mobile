import { storage } from './storage';

const STORAGE_KEY = 'handygo_auth_session_v1';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000'
).replace(/\/+$/, '');

export type ApiRole = 'CUSTOMER' | 'ARTISAN' | 'ADMIN';
export type OtpPurpose = 'VERIFY_CONTACT' | 'PASSWORD_RESET' | 'LOGIN_OTP';

export interface ApiUser {
  id: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  role: ApiRole;
  status: string;
  verifiedAt: string | null;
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
  user: ApiUser;
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

let cachedAuth: AuthPayload | null = null;

export function getCachedAuth(): AuthPayload | null {
  return cachedAuth;
}

export async function saveAuth(payload: AuthPayload): Promise<void> {
  cachedAuth = payload;
  await storage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export async function clearAuth(): Promise<void> {
  cachedAuth = null;
  await storage.removeItem(STORAGE_KEY);
}

export async function loadStoredAuth(): Promise<AuthPayload | null> {
  if (cachedAuth) return cachedAuth;
  const raw = await storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as AuthPayload;
    if (parsed?.accessToken && parsed?.refreshToken && parsed?.user?.id) {
      cachedAuth = parsed;
      return parsed;
    }
  } catch {
    await storage.removeItem(STORAGE_KEY);
  }
  return null;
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
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  } catch {
    throw new ApiError(
      0,
      'Cannot reach the Handygo server. Make sure the backend is running.',
    );
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, extractMessage(body, `Request failed (${res.status})`));
  }
  return body as T;
}

async function refreshSession(): Promise<AuthPayload | null> {
  const current = await loadStoredAuth();
  if (!current?.refreshToken) return null;
  try {
    const refreshed = await rawFetch<AuthPayload>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken: current.refreshToken }),
    });
    await saveAuth(refreshed);
    return refreshed;
  } catch {
    await clearAuth();
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  const { auth = false, ...rest } = options;
  if (!auth) {
    return rawFetch<T>(path, rest);
  }

  const current = await loadStoredAuth();
  if (!current?.accessToken) {
    throw new ApiError(401, 'Please log in to continue.');
  }

  try {
    return await rawFetch<T>(path, { ...rest, token: current.accessToken });
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      const refreshed = await refreshSession();
      if (refreshed?.accessToken) {
        return rawFetch<T>(path, { ...rest, token: refreshed.accessToken });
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
      body: JSON.stringify(data),
    });
    await saveAuth(payload);
    return payload;
  },

  async login(data: { identifier: string; password: string }): Promise<AuthPayload> {
    const payload = await apiRequest<AuthPayload>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    });
    await saveAuth(payload);
    return payload;
  },

  async requestOtp(data: {
    identifier: string;
    purpose?: OtpPurpose;
  }): Promise<{ sent: boolean; message: string; expiresInSeconds?: number; devCode?: string }> {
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
      body: JSON.stringify(data),
    });
    await saveAuth({
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      user: payload.user,
    });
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
    const stored = await loadStoredAuth();
    if (!stored) return null;
    try {
      const { user } = await this.me();
      const latest = getCachedAuth();
      if (latest) {
        await saveAuth({ ...latest, user });
      }
      return user;
    } catch {
      await clearAuth();
      return null;
    }
  },

  async logout(): Promise<void> {
    await clearAuth();
  },
};
