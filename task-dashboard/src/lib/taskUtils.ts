import { Task } from "./types";

/** Short display identifier for a task (e.g. last 6 chars of id, no dashes). */
export function taskShortId(task: Task): string {
  const raw = task.id.replace(/-/g, "").slice(-6);
  return raw.length >= 4 ? raw.toUpperCase() : raw || task.id.slice(0, 6);
}

/** Relative time string (e.g. "2h ago", "yesterday"). */
export function relativeTime(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "yesterday";
  if (diffDays < 7) return `${diffDays}d ago`;
  return d.toLocaleDateString();
}

/** Whether task is overdue (dueAt in the past and not done). */
export function isOverdue(task: Task): boolean {
  if (task.status === "DONE" || !task.dueAt) return false;
  return new Date(task.dueAt).getTime() < Date.now();
}

/** Whether task is due within the next N days (and not done). Default 7 days. */
export function isDueSoon(task: Task, withinDays = 7): boolean {
  if (task.status === "DONE" || !task.dueAt) return false;
  const due = new Date(task.dueAt).getTime();
  const now = Date.now();
  if (due < now) return false;
  const limit = now + withinDays * 24 * 60 * 60 * 1000;
  return due <= limit;
}

/** Format due date for display. */
export function formatDue(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dDay = new Date(d);
  dDay.setHours(0, 0, 0, 0);
  if (dDay.getTime() === today.getTime()) return "Today";
  if (dDay.getTime() === tomorrow.getTime()) return "Tomorrow";
  return d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

/** Due date preset: today end-of-day ISO. */
export function dueToday(): string {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

/** Due date preset: tomorrow end-of-day ISO. */
export function dueTomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

/** Due date preset: 7 days from now end-of-day ISO. */
export function dueNextWeek(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

/** Start date preset: today start-of-day ISO. */
export function startToday(): string {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

/** Start date preset: tomorrow start-of-day ISO. */
export function startTomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}
