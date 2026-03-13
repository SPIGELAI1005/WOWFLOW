export function getStorageItem(keys: string[]): string | null {
  if (typeof window === "undefined") return null;
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value !== null) return value;
  }
  return null;
}

export function setStorageItem(primaryKey: string, value: string, legacyKeys: string[] = []): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(primaryKey, value);
  for (const key of legacyKeys) {
    if (key !== primaryKey) localStorage.removeItem(key);
  }
}

export function removeStorageItem(primaryKey: string, legacyKeys: string[] = []): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(primaryKey);
  for (const key of legacyKeys) {
    if (key !== primaryKey) localStorage.removeItem(key);
  }
}
