"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

const FILTER_STORAGE_KEY = "cofe-filters";

function loadFiltersFromStorage(): TaskFilters {
  if (typeof window === "undefined") return DEFAULT_FILTERS;
  try {
    const raw = localStorage.getItem(FILTER_STORAGE_KEY);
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
    localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(filters));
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
  const [filters, setFiltersState] = useState<TaskFilters>(DEFAULT_FILTERS);
  const [savedViews, setSavedViewsState] = useState<SavedView[]>([]);
  const [lastViewId, setLastViewIdState] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const views = loadSavedViews();
    const lastId = getLastViewId();
    setSavedViewsState(views);
    setLastViewIdState(lastId);
    const view = lastId ? views.find((v) => v.id === lastId) : null;
    setFiltersState(view ? view.filters : loadFiltersFromStorage());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    persistFilters(filters);
  }, [filters, hydrated]);

  const setFilters = useCallback(
    (f: TaskFilters | ((prev: TaskFilters) => TaskFilters)) => {
      setFiltersState((prev) => (typeof f === "function" ? f(prev) : f));
    },
    []
  );

  const setSearch = useCallback((q: string) => {
    setFiltersState((p) => ({ ...p, search: q }));
  }, []);

  const setProjects = useCallback((p: string[]) => {
    setFiltersState((prev) => ({ ...prev, projects: p }));
  }, []);

  const setTags = useCallback((t: string[]) => {
    setFiltersState((prev) => ({ ...prev, tags: t }));
  }, []);

  const setStatuses = useCallback((s: Task["status"][]) => {
    setFiltersState((prev) => ({ ...prev, statuses: s }));
  }, []);

  const setSort = useCallback((s: TaskFilters["sort"]) => {
    setFiltersState((prev) => ({ ...prev, sort: s }));
  }, []);

  const toggleProject = useCallback((p: string) => {
    setFiltersState((prev) => {
      const next = prev.projects.includes(p)
        ? prev.projects.filter((x) => x !== p)
        : [...prev.projects, p];
      return { ...prev, projects: next };
    });
  }, []);

  const toggleTag = useCallback((t: string) => {
    setFiltersState((prev) => {
      const next = prev.tags.includes(t)
        ? prev.tags.filter((x) => x !== t)
        : [...prev.tags, t];
      return { ...prev, tags: next };
    });
  }, []);

  const toggleStatus = useCallback((s: Task["status"]) => {
    setFiltersState((prev) => {
      const next = prev.statuses.includes(s)
        ? prev.statuses.filter((x) => x !== s)
        : [...prev.statuses, s];
      return { ...prev, statuses: next };
    });
  }, []);

  const setImportantOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => ({ ...prev, importantOnly: v }));
  }, []);
  const setUrgentOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => ({ ...prev, urgentOnly: v }));
  }, []);
  const setOverdueOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => ({ ...prev, overdueOnly: v }));
  }, []);
  const setDueSoonOnly = useCallback((v: boolean) => {
    setFiltersState((prev) => ({ ...prev, dueSoonOnly: v }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState(DEFAULT_FILTERS);
    setLastViewId(null);
    setLastViewIdState(null);
  }, []);

  const applySavedView = useCallback((id: string) => {
    const views = loadSavedViews();
    const view = views.find((v) => v.id === id);
    if (view) {
      setFiltersState(view.filters);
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
