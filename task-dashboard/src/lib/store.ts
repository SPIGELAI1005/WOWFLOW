import fs from "fs";
import { TASKS_JSON_PATH } from "./paths";
import { Task, TaskStore, TaskStatus } from "./types";

function nowIso() {
  return new Date().toISOString();
}

function defaultStore(): TaskStore {
  return { version: 1, updatedAt: nowIso(), tasks: [] };
}

export function readStore(): TaskStore {
  if (!fs.existsSync(TASKS_JSON_PATH)) return defaultStore();
  const raw = fs.readFileSync(TASKS_JSON_PATH, "utf8");
  try {
    const parsed = JSON.parse(raw) as TaskStore;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks)) return defaultStore();
    return parsed;
  } catch {
    return defaultStore();
  }
}

export function writeStore(store: TaskStore) {
  store.updatedAt = nowIso();
  fs.writeFileSync(TASKS_JSON_PATH, JSON.stringify(store, null, 2), "utf8");
}

export function normalizeOrders(tasks: Task[]): Task[] {
  // Ensure deterministic order per status
  const byStatus: Record<TaskStatus, Task[]> = {
    BACKLOG: [],
    INBOX: [],
    NOW: [],
    NEXT: [],
    LATER: [],
    DONE: [],
  };
  for (const t of tasks) byStatus[t.status].push(t);

  const out: Task[] = [];
  (Object.keys(byStatus) as TaskStatus[]).forEach((s) => {
    byStatus[s]
      .sort((a, b) => a.order - b.order)
      .forEach((t, i) => out.push({ ...t, order: i }));
  });
  return out;
}
