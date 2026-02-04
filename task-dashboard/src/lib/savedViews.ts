import type { TaskFilters } from "./filterTypes";

const STORAGE_KEY_VIEWS = "cofe-saved-views";
const STORAGE_KEY_LAST_VIEW = "cofe-last-view-id";

export interface SavedView {
  id: string;
  name: string;
  filters: TaskFilters;
  createdAt: string;
}

export function loadSavedViews(): SavedView[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY_VIEWS);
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
    localStorage.setItem(STORAGE_KEY_VIEWS, JSON.stringify(views));
  } catch {
    // ignore
  }
}

export function getLastViewId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(STORAGE_KEY_LAST_VIEW);
}

export function setLastViewId(id: string | null): void {
  if (typeof window === "undefined") return;
  if (id) localStorage.setItem(STORAGE_KEY_LAST_VIEW, id);
  else localStorage.removeItem(STORAGE_KEY_LAST_VIEW);
}
