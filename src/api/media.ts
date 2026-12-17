import { Platform } from 'react-native';
import {
  API_BASE_URL,
  API_ORIGIN,
  ApiError,
  apiRequest,
  getAccessToken,
  refreshAccessToken,
} from './client';

export type MediaFolder = 'avatars' | 'portfolio' | 'jobs' | 'completions';
export type MediaPurpose =
  | 'PROFILE_AVATAR'
  | 'ARTISAN_PORTFOLIO'
  | 'JOB_REQUEST'
  | 'JOB_COMPLETION'
  | 'KYC_DOCUMENT';

export type MediaVisibility = 'PUBLIC' | 'PRIVATE' | 'RESTRICTED';

const FOLDER_TO_PURPOSE: Record<MediaFolder, MediaPurpose> = {
  avatars: 'PROFILE_AVATAR',
  portfolio: 'ARTISAN_PORTFOLIO',
  jobs: 'JOB_REQUEST',
  completions: 'JOB_COMPLETION',
};

export interface UploadedMedia {
  id: string;
  url: string;
  signedUrl: string;
  fullUrl: string;
  previewUrl: string;
  purpose: MediaPurpose;
  visibility: MediaVisibility;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
}

const MAX_BYTES = 5 * 1024 * 1024;
const UPLOAD_TIMEOUT_MS = 25_000;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  externalSignal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }
  const timer = setTimeout(() => controller.abort(), UPLOAD_TIMEOUT_MS);

  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      if (externalSignal?.aborted) {
        throw new ApiError(0, 'Upload cancelled.', 'UPLOAD_CANCELLED');
      }
      throw new ApiError(0, 'Upload timed out. Check your connection and retry.', 'TIMEOUT');
    }
    throw new ApiError(0, 'Network error during upload. Please retry.', 'NETWORK_ERROR');
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function postUpload(
  formData: FormData,
  purpose: MediaPurpose,
  signal?: AbortSignal,
): Promise<UploadedMedia> {
  let token = getAccessToken();
  if (!token) {
    const refreshed = await refreshAccessToken();
    token = refreshed?.accessToken ?? null;
  }
  if (!token) {
    throw new ApiError(401, 'Please log in to upload photos.');
  }

  const attempt = async (accessToken: string) =>
    fetchWithTimeout(
      `${API_BASE_URL}/media/upload?purpose=${encodeURIComponent(purpose)}`,
      {
        method: 'POST',
        credentials: 'include',
        headers: { Authorization: `Bearer ${accessToken}` },
        body: formData,
      },
      signal,
    );

  let res = await attempt(token);
  if (res.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed?.accessToken) {
      res = await attempt(refreshed.accessToken);
    }
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (Array.isArray(body?.message) ? body.message[0] : body?.message) ||
      `Upload failed (${res.status})`;
    throw new ApiError(res.status, msg, body?.error || 'UPLOAD_ERROR');
  }

  const m = body.media;
  const fullUrl = resolveMediaUrl(m.url) || m.url;
  const previewUrl = resolveMediaUrl(m.signedUrl || m.url) || fullUrl;

  return {
    ...m,
    fullUrl,
    previewUrl,
  };
}

function pickFileOnWeb(): Promise<File | null> {
  return new Promise(resolve => {
    if (typeof document === 'undefined') {
      resolve(null);
      return;
    }
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/jpeg,image/png,image/webp';
    input.onchange = () => {
      const file = input.files?.[0] ?? null;
      resolve(file);
    };
    input.oncancel = () => resolve(null);
    input.click();
  });
}

function resolvePurposeInput(target: MediaFolder | MediaPurpose): MediaPurpose {
  if (target in FOLDER_TO_PURPOSE) {
    return FOLDER_TO_PURPOSE[target as MediaFolder];
  }
  return target as MediaPurpose;
}

/**
 * Opens the platform photo picker, validates MIME & 5 MB size client-side,
 * uploads to POST /api/v1/media/upload with timeout/cancellation support,
 * and returns the persisted MediaAsset metadata. Returns null if cancelled.
 */
export async function pickAndUploadImage(
  target: MediaFolder | MediaPurpose,
  options?: { signal?: AbortSignal },
): Promise<UploadedMedia | null> {
  const purpose = resolvePurposeInput(target);

  if (Platform.OS === 'web') {
    const file = await pickFileOnWeb();
    if (!file) return null;
    if (file.size > MAX_BYTES) {
      throw new ApiError(400, 'Image must be 5 MB or smaller.');
    }
    if (file.type && !ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
      throw new ApiError(400, 'Please select a JPEG, PNG, or WebP image.');
    }
    const form = new FormData();
    form.append('file', file);
    return postUpload(form, purpose, options?.signal);
  }

  throw new ApiError(
    501,
    'Install expo-image-picker for native camera/gallery uploads in EAS builds.',
  );
}

export async function deleteMediaAsset(id: string): Promise<void> {
  await apiRequest<{ deleted: boolean }>(`/media/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    auth: true,
  });
}
