export type TaskStatus = "BACKLOG" | "INBOX" | "NOW" | "NEXT" | "LATER" | "DONE";

export type Task = {
  id: string;
  title: string;
  notes?: string;
  status: TaskStatus;
  order: number;

  // Eisenhower
  important: boolean;
  urgent: boolean;

  // Optional scheduling
  startAt?: string; // ISO
  dueAt?: string; // ISO

  project?: string;
  tags?: string[];

  createdAt: string; // ISO
  updatedAt: string; // ISO
};

export type TaskStore = {
  version: 1;
  updatedAt: string;
  tasks: Task[];
};

export const STATUSES: TaskStatus[] = ["INBOX", "NOW", "NEXT", "LATER", "DONE", "BACKLOG"];

export const STATUS_LABEL: Record<TaskStatus, string> = {
  BACKLOG: "Backlog",
  INBOX: "Inbox",
  NOW: "Now",
  NEXT: "Next",
  LATER: "Later",
  DONE: "Done",
};

export const statusToMdHeading: Record<TaskStatus, string> = {
  BACKLOG: "BACKLOG (not yet triaged)",
  NOW: "NOW (today)",
  NEXT: "NEXT (soon)",
  LATER: "LATER (someday)",
  INBOX: "INBOX (uncategorized)",
  DONE: "DONE (completed)",
};
