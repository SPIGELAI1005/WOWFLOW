import type { TaskFilters } from "./filterTypes";

import { getStorageItem, removeStorageItem, setStorageItem } from "./storage";

const STORAGE_KEY_VIEWS = "wowflow-saved-views";
const LEGACY_STORAGE_KEY_VIEWS = "cofe-saved-views";
const STORAGE_KEY_LAST_VIEW = "wowflow-last-view-id";
const LEGACY_STORAGE_KEY_LAST_VIEW = "cofe-last-view-id";

export interface SavedView {
  id: string;
  name: string;
  filters: TaskFilters;
  createdAt: string;
}

export function loadSavedViews(): SavedView[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = getStorageItem([STORAGE_KEY_VIEWS, LEGACY_STORAGE_KEY_VIEWS]);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is SavedView =>
        v &&
        typeof v === "object" &&
        typeof v.id === "string" &&
        typeof v.name === "string" &&
        v.filters != null
    );
  } catch {
    return [];
  }
}

export function saveSavedViews(views: SavedView[]): void {
  if (typeof window === "undefined") return;
  try {
    setStorageItem(STORAGE_KEY_VIEWS, JSON.stringify(views), [LEGACY_STORAGE_KEY_VIEWS]);
  } catch {
    // ignore
  }
}

export function getLastViewId(): string | null {
  if (typeof window === "undefined") return null;
  return getStorageItem([STORAGE_KEY_LAST_VIEW, LEGACY_STORAGE_KEY_LAST_VIEW]);
}

export function setLastViewId(id: string | null): void {
  if (typeof window === "undefined") return;
  if (id) setStorageItem(STORAGE_KEY_LAST_VIEW, id, [LEGACY_STORAGE_KEY_LAST_VIEW]);
  else removeStorageItem(STORAGE_KEY_LAST_VIEW, [LEGACY_STORAGE_KEY_LAST_VIEW]);
}
