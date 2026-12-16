const memoryStore = new Map<string, string>();

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export const storage = {
  async getItem(key: string): Promise<string | null> {
    if (hasLocalStorage()) {
      return window.localStorage.getItem(key);
    }
    return memoryStore.get(key) ?? null;
  },

  async setItem(key: string, value: string): Promise<void> {
    if (hasLocalStorage()) {
      window.localStorage.setItem(key, value);
      return;
    }
    memoryStore.set(key, value);
  },

  async removeItem(key: string): Promise<void> {
    if (hasLocalStorage()) {
      window.localStorage.removeItem(key);
      return;
    }
    memoryStore.delete(key);
  },
};
