import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const memoryStore = new Map<string, string>();
const isNative = Platform.OS === 'ios' || Platform.OS === 'android';

/**
 * SecureStore keys may only contain alphanumeric characters, ".", "-", and "_".
 */
function toSafeKey(key: string): string {
  const sanitized = key.replace(/[^a-zA-Z0-9._-]/g, '_');
  return sanitized.length > 0 ? sanitized : 'handygo_key';
}

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

const NATIVE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
};

/**
 * Platform-aware storage adapter:
 * - iOS / Android: OS-backed Keychain / Keystore via expo-secure-store
 * - Web: window.localStorage for non-secret UI preferences only
 *   (web refresh tokens live strictly in backend HttpOnly cookies)
 */
export const storage = {
  async getItem(key: string): Promise<string | null> {
    const safeKey = toSafeKey(key);
    if (isNative) {
      try {
        return await SecureStore.getItemAsync(safeKey, NATIVE_STORE_OPTIONS);
      } catch {
        return memoryStore.get(safeKey) ?? null;
      }
    }
    if (hasLocalStorage()) {
      return window.localStorage.getItem(safeKey);
    }
    return memoryStore.get(safeKey) ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    const safeKey = toSafeKey(key);
    if (isNative) {
      try {
        await SecureStore.setItemAsync(safeKey, value, NATIVE_STORE_OPTIONS);
        return;
      } catch {
        memoryStore.set(safeKey, value);
        return;
      }
    }
    if (hasLocalStorage()) {
      window.localStorage.setItem(safeKey, value);
      return;
    }
    memoryStore.set(safeKey, value);
  },

  async removeItem(key: string): Promise<void> {
    const safeKey = toSafeKey(key);
    if (isNative) {
      try {
        await SecureStore.deleteItemAsync(safeKey, NATIVE_STORE_OPTIONS);
      } catch {
        // ignore fallback cleanup
      }
      memoryStore.delete(safeKey);
      return;
    }
    if (hasLocalStorage()) {
      window.localStorage.removeItem(safeKey);
      return;
    }
    memoryStore.delete(safeKey);
  },
};
