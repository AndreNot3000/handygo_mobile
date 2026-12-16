import { Platform } from 'react-native';
import {
  API_BASE_URL,
  API_ORIGIN,
  ApiError,
  getAccessToken,
  refreshAccessToken,
} from './client';

export type MediaFolder = 'avatars' | 'portfolio' | 'jobs' | 'completions';

export interface UploadedMedia {
  id: string;
  url: string;
  fullUrl: string;
  folder: string;
  filename: string;
  mimeType: string;
  size: number;
}

const MAX_BYTES = 5 * 1024 * 1024;

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}

async function postUpload(formData: FormData, folder: MediaFolder): Promise<UploadedMedia> {
  let token = getAccessToken();
  if (!token) {
    const refreshed = await refreshAccessToken();
    token = refreshed?.accessToken ?? null;
  }
  if (!token) {
    throw new ApiError(401, 'Please log in to upload photos.');
  }

  const attempt = async (accessToken: string) =>
    fetch(`${API_BASE_URL}/media/upload?folder=${encodeURIComponent(folder)}`, {
      method: 'POST',
      credentials: 'include',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: formData,
    });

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
    throw new ApiError(res.status, msg);
  }

  const m = body.media;
  return {
    ...m,
    fullUrl: resolveMediaUrl(m.url) || m.url,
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

/**
 * Opens the platform photo picker, validates size, uploads to POST /api/v1/media/upload,
 * and returns the persisted media URL. Returns null if the user cancels.
 */
export async function pickAndUploadImage(
  folder: MediaFolder,
): Promise<UploadedMedia | null> {
  if (Platform.OS === 'web') {
    const file = await pickFileOnWeb();
    if (!file) return null;
    if (file.size > MAX_BYTES) {
      throw new ApiError(400, 'Image must be 5 MB or smaller.');
    }
    const form = new FormData();
    form.append('file', file);
    return postUpload(form, folder);
  }

  throw new ApiError(
    501,
    'Install expo-image-picker for native camera/gallery uploads in EAS builds.',
  );
}
