import type { Task, TaskStatus } from "./types";
import { isOverdue, isDueSoon } from "./taskUtils";

export interface TaskFilters {
  search: string;
  projects: string[];
  tags: string[];
  statuses: TaskStatus[];
  importantOnly: boolean;
  urgentOnly: boolean;
  overdueOnly: boolean;
  dueSoonOnly: boolean;
  sort: "due" | "updated" | "priority";
}

export const DEFAULT_FILTERS: TaskFilters = {
  search: "",
  projects: [],
  tags: [],
  statuses: [],
  importantOnly: false,
  urgentOnly: false,
  overdueOnly: false,
  dueSoonOnly: false,
  sort: "updated",
};

function matchesSearch(task: Task, q: string): boolean {
  if (!q.trim()) return true;
  const lower = q.trim().toLowerCase();
  const titleMatch = task.title.toLowerCase().includes(lower);
  const notesMatch = task.notes?.toLowerCase().includes(lower) ?? false;
  return titleMatch || notesMatch;
}

function matchesProjects(task: Task, projects: string[]): boolean {
  if (projects.length === 0) return true;
  const p = (task.project || "").trim();
  return p ? projects.includes(p) : false;
}

function matchesTags(task: Task, tags: string[]): boolean {
  if (tags.length === 0) return true;
  const taskTags = task.tags ?? [];
  return tags.some((t) => taskTags.includes(t));
}

function matchesStatuses(task: Task, statuses: TaskStatus[]): boolean {
  if (statuses.length === 0) return true;
  return statuses.includes(task.status);
}

function matchesPriority(
  task: Task,
  opts: {
    importantOnly: boolean;
    urgentOnly: boolean;
    overdueOnly: boolean;
    dueSoonOnly: boolean;
  }
): boolean {
  if (opts.importantOnly && !task.important) return false;
  if (opts.urgentOnly && !task.urgent) return false;
  if (opts.overdueOnly && !isOverdue(task)) return false;
  if (opts.dueSoonOnly && !isDueSoon(task)) return false;
  return true;
}

function compareTasks(a: Task, b: Task, sort: TaskFilters["sort"]): number {
  switch (sort) {
    case "due": {
      const aDue = a.dueAt ? new Date(a.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      const bDue = b.dueAt ? new Date(b.dueAt).getTime() : Number.MAX_SAFE_INTEGER;
      return aDue - bDue;
    }
    case "updated":
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    case "priority": {
      const score = (t: Task) =>
        (t.important ? 2 : 0) + (t.urgent ? 4 : 0) + (isOverdue(t) ? 8 : 0);
      return score(b) - score(a);
    }
    default:
      return 0;
  }
}

/** Single source of truth: filter and sort tasks. Memoize the result in the caller with useMemo(selectVisibleTasks(tasks, filters), [tasks, filters]). */
export function selectVisibleTasks(tasks: Task[], filters: TaskFilters): Task[] {
  let result = tasks;

  if (filters.search.trim()) {
    result = result.filter((t) => matchesSearch(t, filters.search));
  }
  if (filters.projects.length > 0) {
    result = result.filter((t) => matchesProjects(t, filters.projects));
  }
  if (filters.tags.length > 0) {
    result = result.filter((t) => matchesTags(t, filters.tags));
  }
  if (filters.statuses.length > 0) {
    result = result.filter((t) => matchesStatuses(t, filters.statuses));
  }
  if (
    filters.importantOnly ||
    filters.urgentOnly ||
    filters.overdueOnly ||
    filters.dueSoonOnly
  ) {
    result = result.filter((t) =>
      matchesPriority(t, {
        importantOnly: filters.importantOnly,
        urgentOnly: filters.urgentOnly,
        overdueOnly: filters.overdueOnly,
        dueSoonOnly: filters.dueSoonOnly,
      })
    );
  }

  return [...result].sort((a, b) => compareTasks(a, b, filters.sort));
}

/** Extract unique projects and tags from tasks for filter options. */
export function extractFilterOptions(tasks: Task[]): {
  projects: string[];
  tags: string[];
} {
  const projectSet = new Set<string>();
  const tagSet = new Set<string>();
  for (const t of tasks) {
    if (t.project?.trim()) projectSet.add(t.project.trim());
    for (const tag of t.tags ?? []) {
      if (tag?.trim()) tagSet.add(tag.trim());
    }
  }
  return {
    projects: [...projectSet].sort((a, b) => a.localeCompare(b)),
    tags: [...tagSet].sort((a, b) => a.localeCompare(b)),
  };
}
