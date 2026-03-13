"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import type { TaskFilters } from "@/lib/filterTypes";
import {
  DEFAULT_FILTERS,
  selectVisibleTasks,
  extractFilterOptions,
} from "@/lib/filterTypes";
import type { Task } from "@/lib/types";
import {
  loadSavedViews,
  saveSavedViews,
  getLastViewId,
  setLastViewId,
  type SavedView,
} from "@/lib/savedViews";
import { getStorageItem, setStorageItem } from "@/lib/storage";

const FILTER_STORAGE_KEY = "wowflow-filters";
const LEGACY_FILTER_STORAGE_KEYS = ["cofe-filters"];

function loadFiltersFromStorage(): TaskFilters {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = getStorageItem([FILTER_STORAGE_KEY, ...LEGACY_FILTER_STORAGE_KEYS]);
    if (!raw) return DEFAULT_FILTERS;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object") {
      return { ...DEFAULT_FILTERS, ...parsed } as TaskFilters;
    }
  } catch {
    // ignore
  }
  return DEFAULT_FILTERS;
}

function persistFilters(filters: TaskFilters): void {
  if (typeof window === "undefined") return;
  try {
    setStorageItem(FILTER_STORAGE_KEY, JSON.stringify(filters), LEGACY_FILTER_STORAGE_KEYS);
  } catch {
    // ignore
  }
}

interface FilterContextValue {
  filters: TaskFilters;
  setFilters: (f: TaskFilters | ((prev: TaskFilters) => TaskFilters)) => void;
  setSearch: (q: string) => void;
  setProjects: (p: string[]) => void;
  setTags: (t: string[]) => void;
  setStatuses: (s: Task["status"][]) => void;
  setSort: (s: TaskFilters["sort"]) => void;
  toggleProject: (p: string) => void;
  toggleTag: (t: string) => void;
  toggleStatus: (s: Task["status"]) => void;
  setImportantOnly: (v: boolean) => void;
  setUrgentOnly: (v: boolean) => void;
  setOverdueOnly: (v: boolean) => void;
  setDueSoonOnly: (v: boolean) => void;
  resetFilters: () => void;
  savedViews: SavedView[];
  lastViewId: string | null;
  applySavedView: (id: string) => void;
  saveCurrentView: (name: string) => void;
  deleteSavedView: (id: string) => void;
  setLastView: (id: string | null) => void;
}

const FilterContext = createContext<FilterContextValue | null>(null);

export function FilterProvider({ children }: { children: React.ReactNode }) {
  const [savedViews, setSavedViewsState] = useState<SavedView[]>(() => loadSavedViews());
  const [lastViewId, setLastViewIdState] = useState<string | null>(() => getLastViewId());
  const [filters, setFiltersState] = useState<TaskFilters>(() => {
    const views = loadSavedViews();
    const lastId = getLastViewId();
    const view = lastId ? views.find((v) => v.id === lastId) : null;
    return view ? view.filters : loadFiltersFromStorage();
  });

  const setFilters = useCallback(
    (f: TaskFilters | ((prev: TaskFilters) => TaskFilters)) => {
      setFiltersState((prev) => {
        const next = typeof f === "function" ? f(prev) : f;
        persistFilters(next);
        return next;
      });
    },
    []
  );

  const setSearch = useCallback((q: string) => {
    setFiltersState((prev) => {
      const next = { ...prev, search: q };
      persistFilters(next);
      return next;
    });
  }, []);

  const setProjects = useCallback((p: string[]) => {
    setFiltersState((prev) => {
      const next = { ...prev, projects: p };
      persistFilters(next);
      return next;
    });
  }, []);

  const setTags = useCallback((t: string[]) => {
    setFiltersState((prev) => {
      const next = { ...prev, tags: t };
      persistFilters(next);
      return next;
    });
  }, []);

  const setStatuses = useCallback((s: Task["status"][]) => {
    setFiltersState((prev) => {
      const next = { ...prev, statuses: s };
      persistFilters(next);
      return next;
    });
  }, []);

  const setSort = useCallback((s: TaskFilters["sort"]) => {
    setFiltersState((prev) => {
      const next = { ...prev, sort: s };
      persistFilters(next);
      return next;
    });
  }, []);

  const toggleProject = useCallback((p: string) => {
    setFiltersState((prev) => {
      const next = prev.projects.includes(p)
        ? prev.projects.filter((x) => x !== p)
        : [...prev.projects, p];
      const updated = { ...prev, projects: next };
      persistFilters(updated);
      return updated;
    });
  }, []);

  const toggleTag = useCallback((t: string) => {
    setFiltersState((prev) => {
      const next = prev.tags.includes(t)
        ? prev.tags.filter((x) => x !== t)
        : [...prev.tags, t];
      const updated = { ...prev, tags: next };
      persistFilters(updated);
      return updated;
    });
  }, []);

  const toggleStatus = useCallback((s: Task["status"]) => {
    setFiltersState((prev) => {
      const next = prev.statuses.includes(s)
        ? prev.statuses.filter((x) => x !== s)
        : [...prev.statuses, s];
      const updated = { ...prev, statuses: next };
      persistFilters(updated);
      return updated;
    });
  }, []);

  const setImportantOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => {
      const next = { ...prev, importantOnly: v };
      persistFilters(next);
      return next;
    });
  }, []);
  const setUrgentOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => {
      const next = { ...prev, urgentOnly: v };
      persistFilters(next);
      return next;
    });
  }, []);
  const setOverdueOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => {
      const next = { ...prev, overdueOnly: v };
      persistFilters(next);
      return next;
    });
  }, []);
  const setDueSoonOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => {
      const next = { ...prev, dueSoonOnly: v };
      persistFilters(next);
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
    persistFilters(DEFAULT_FILTERS);
    setLastViewId(null);
    setLastViewIdState(null);
  }, []);

  const applySavedView = useCallback((id: string) => {
    const views = loadSavedViews();
    const view = views.find((v) => v.id === id);
    if (view) {
      setFiltersState(view.filters);
      persistFilters(view.filters);
      setLastViewId(id);
      setLastViewIdState(id);
    }
  }, []);

  const saveCurrentView = useCallback((name: string) => {
    const views = loadSavedViews();
    const id = `view-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const newView: SavedView = {
      id,
      name: name.trim() || "Untitled",
      filters: filters,
      createdAt: new Date().toISOString(),
    };
    const next = [...views, newView];
    setSavedViewsState(next);
    saveSavedViews(next);
    setLastViewId(id);
    setLastViewIdState(id);
    setFiltersState(filters);
    persistFilters(filters);
  }, [filters]);

  const deleteSavedView = useCallback((id: string) => {
    const next = savedViews.filter((v) => v.id !== id);
    setSavedViewsState(next);
    saveSavedViews(next);
    if (lastViewId === id) {
      setLastViewId(null);
      setLastViewIdState(null);
    }
  }, [savedViews, lastViewId]);

  const setLastView = useCallback((id: string | null) => {
    setLastViewId(id ?? null);
    setLastViewIdState(id);
  }, []);

  const value = useMemo<FilterContextValue>(
    () => ({
      filters,
      setFilters,
      setSearch,
      setProjects,
      setTags,
      setStatuses,
      setSort,
      toggleProject,
      toggleTag,
      toggleStatus,
      setImportantOnly,
      setUrgentOnly,
      setOverdueOnly,
      setDueSoonOnly,
      resetFilters,
      savedViews,
      lastViewId,
      applySavedView,
      saveCurrentView,
      deleteSavedView,
      setLastView,
    }),
    [
      filters,
      setFilters,
      setSearch,
      setProjects,
      setTags,
      setStatuses,
      setSort,
      toggleProject,
      toggleTag,
      toggleStatus,
      setImportantOnly,
      setUrgentOnly,
      setOverdueOnly,
      setDueSoonOnly,
      resetFilters,
      savedViews,
      lastViewId,
      applySavedView,
      saveCurrentView,
      deleteSavedView,
      setLastView,
    ]
  );

  return (
    <FilterContext.Provider value={value}>{children}</FilterContext.Provider>
  );
}

export function useFilter(): FilterContextValue {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error("useFilter must be used within FilterProvider");
  return ctx;
}

/** Use visible tasks from filter context; memoized. */
export function useVisibleTasks(tasks: Task[]): Task[] {
  const { filters } = useFilter();
  return useMemo(
    () => selectVisibleTasks(tasks, filters),
    [tasks, filters]
  );
}

export function useFilterOptions(tasks: Task[]) {
  return useMemo(() => extractFilterOptions(tasks), [tasks]);
}
