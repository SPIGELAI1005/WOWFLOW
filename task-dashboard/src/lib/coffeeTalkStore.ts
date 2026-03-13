// Coffee Talk Store - Persistence and state management

import type { Task } from "./types";
import type {
  CoffeeTalkDay,
  CoffeeTalkItem,
  CoffeeTalkTodoItem,
  CoffeeTalkProjectItem,
  CoffeeTalkSectionKey,
  CoffeeTalkDayPreview,
} from "./coffeeTalkTypes";
import { generateCoffeeTalkId, getTodayDateKey } from "./coffeeTalkTypes";

const STORAGE_KEY = "coffeeTalk";

interface CoffeeTalkStorage {
  version: 1;
  days: Record<string, CoffeeTalkDay>;
}

// Read all Coffee Talk data from localStorage
function readStorage(): CoffeeTalkStorage {
  if (typeof window === "undefined") {
    return { version: 1, days: {} };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { version: 1, days: {} };
    const parsed = JSON.parse(raw) as CoffeeTalkStorage;
    if (parsed.version !== 1) return { version: 1, days: {} };
    return parsed;
  } catch {
    return { version: 1, days: {} };
  }
}

// Write Coffee Talk data to localStorage
function writeStorage(storage: CoffeeTalkStorage): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
}

// Get a specific day
export function getCoffeeTalkDay(dateKey: string): CoffeeTalkDay | null {
  const storage = readStorage();
  return storage.days[dateKey] ?? null;
}

// Get or create today's Coffee Talk day
export function getOrCreateToday(tasks: Task[]): CoffeeTalkDay {
  const dateKey = getTodayDateKey();
  const existing = getCoffeeTalkDay(dateKey);
  if (existing) return existing;

  // Bootstrap new day
  return bootstrapNewDay(dateKey, tasks);
}

// Bootstrap a new day with pre-filled data from tasks
function bootstrapNewDay(dateKey: string, tasks: Task[]): CoffeeTalkDay {
  const now = new Date().toISOString();
  const todayStart = new Date(dateKey + "T00:00:00");
  const todayEnd = new Date(dateKey + "T23:59:59");

  // Find tasks for TOP To-Do's:
  // - status = NOW
  // - due today
  // - urgent tasks
  const topTodoTasks = tasks.filter((t) => {
    if (t.status === "DONE") return false;
    if (t.status === "NOW") return true;
    if (t.urgent) return true;
    if (t.dueAt) {
      const dueDate = new Date(t.dueAt);
      return dueDate >= todayStart && dueDate <= todayEnd;
    }
    return false;
  });

  const topTodos: CoffeeTalkTodoItem[] = topTodoTasks.slice(0, 10).map((t) => ({
    id: generateCoffeeTalkId(),
    text: t.title,
    taskId: t.id,
    isLightweight: false,
    createdBy: "user",
    relatedProjectId: t.project,
    tags: t.tags,
    createdAt: now,
    updatedAt: now,
  }));

  // Get unique projects from tasks
  const projectSet = new Set<string>();
  tasks.forEach((t) => {
    if (t.project) projectSet.add(t.project);
  });

  const myProjects: CoffeeTalkProjectItem[] = Array.from(projectSet)
    .slice(0, 5)
    .map((projectTag) => {
      const projectTasks = tasks.filter((t) => t.project === projectTag);
      const completed = projectTasks.filter((t) => t.status === "DONE").length;
      return {
        id: generateCoffeeTalkId(),
        text: projectTag,
        projectTag,
        completedTasks: completed,
        totalTasks: projectTasks.length,
        createdBy: "user" as const,
        createdAt: now,
        updatedAt: now,
      };
    });

  const newDay: CoffeeTalkDay = {
    date: dateKey,
    topNews: [],
    topBusinessIdeas: [],
    topTodos,
    myProjects,
    myAchievements: [],
    improvements: [],
    lessonsLearned: [],
    createdAt: now,
    updatedAt: now,
  };

  // Save immediately
  saveCoffeeTalkDay(newDay);

  return newDay;
}

// Save a Coffee Talk day
export function saveCoffeeTalkDay(day: CoffeeTalkDay): void {
  const storage = readStorage();
  storage.days[day.date] = {
    ...day,
    updatedAt: new Date().toISOString(),
  };
  writeStorage(storage);
}

// Get all days for archive
export function getAllCoffeeTalkDays(): CoffeeTalkDay[] {
  const storage = readStorage();
  return Object.values(storage.days).sort((a, b) =>
    b.date.localeCompare(a.date)
  );
}

// Get archive previews (lightweight list)
export function getCoffeeTalkArchivePreviews(): CoffeeTalkDayPreview[] {
  const days = getAllCoffeeTalkDays();
  return days.map((d) => ({
    date: d.date,
    achievementCount: d.myAchievements.length,
    lessonsCount: d.lessonsLearned.length,
    completedTodosCount: d.topTodos.filter((t) => t.tags?.includes("done")).length,
    totalTodosCount: d.topTodos.length,
  }));
}

// Add item to a section
export function addItemToSection(
  dateKey: string,
  section: CoffeeTalkSectionKey,
  item: CoffeeTalkItem | CoffeeTalkTodoItem | CoffeeTalkProjectItem
): CoffeeTalkDay | null {
  const day = getCoffeeTalkDay(dateKey);
  if (!day) return null;

  const updatedDay = { ...day };
  (updatedDay[section] as (typeof item)[]) = [...day[section], item];
  saveCoffeeTalkDay(updatedDay);
  return updatedDay;
}

// Update item in a section
export function updateItemInSection(
  dateKey: string,
  section: CoffeeTalkSectionKey,
  itemId: string,
  updates: Partial<CoffeeTalkItem>
): CoffeeTalkDay | null {
  const day = getCoffeeTalkDay(dateKey);
  if (!day) return null;

  const updatedDay = { ...day };
  const items = [...day[section]] as CoffeeTalkItem[];
  const idx = items.findIndex((i) => i.id === itemId);
  if (idx === -1) return null;

  items[idx] = {
    ...items[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  (updatedDay[section] as CoffeeTalkItem[]) = items;
  saveCoffeeTalkDay(updatedDay);
  return updatedDay;
}

// Remove item from a section
export function removeItemFromSection(
  dateKey: string,
  section: CoffeeTalkSectionKey,
  itemId: string
): CoffeeTalkDay | null {
  const day = getCoffeeTalkDay(dateKey);
  if (!day) return null;

  const updatedDay = { ...day };
  const items = day[section] as CoffeeTalkItem[];
  (updatedDay[section] as CoffeeTalkItem[]) = items.filter((i) => i.id !== itemId);
  saveCoffeeTalkDay(updatedDay);
  return updatedDay;
}

// Reorder items in a section
export function reorderItemsInSection(
  dateKey: string,
  section: CoffeeTalkSectionKey,
  itemIds: string[]
): CoffeeTalkDay | null {
  const day = getCoffeeTalkDay(dateKey);
  if (!day) return null;

  const items = day[section] as CoffeeTalkItem[];
  const itemMap = new Map(items.map((i) => [i.id, i]));
  const reordered = itemIds
    .map((id) => itemMap.get(id))
    .filter((i): i is CoffeeTalkItem => i !== undefined);

  const updatedDay = { ...day };
  (updatedDay[section] as CoffeeTalkItem[]) = reordered;
  saveCoffeeTalkDay(updatedDay);
  return updatedDay;
}

// Create a new Coffee Talk item
export function createCoffeeTalkItem(
  text: string,
  createdBy: "user" | "wowflow-ai" | "openclaw" = "user",
  options?: {
    tags?: string[];
    relatedTaskId?: string;
    relatedProjectId?: string;
  }
): CoffeeTalkItem {
  const now = new Date().toISOString();
  return {
    id: generateCoffeeTalkId(),
    text,
    createdBy,
    tags: options?.tags,
    relatedTaskId: options?.relatedTaskId,
    relatedProjectId: options?.relatedProjectId,
    createdAt: now,
    updatedAt: now,
  };
}

// Create a new Todo item (for TOP To-Do's section)
export function createCoffeeTalkTodoItem(
  text: string,
  options?: {
    taskId?: string;
    isLightweight?: boolean;
    tags?: string[];
    relatedProjectId?: string;
  }
): CoffeeTalkTodoItem {
  const now = new Date().toISOString();
  return {
    id: generateCoffeeTalkId(),
    text,
    taskId: options?.taskId,
    isLightweight: options?.isLightweight ?? true,
    createdBy: "user",
    tags: options?.tags,
    relatedProjectId: options?.relatedProjectId,
    createdAt: now,
    updatedAt: now,
  };
}
