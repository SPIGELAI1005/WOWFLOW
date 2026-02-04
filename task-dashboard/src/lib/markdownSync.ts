import fs from "fs";
import { TASKS_MD_PATH } from "./paths";
import { statusToMdHeading, Task, TaskStatus } from "./types";

function mdEscape(s: string) {
  return s.replace(/\r?\n/g, " ").trim();
}

function sectionRegex(title: string) {
  // Matches "## TITLE" until next "## " or end
  return new RegExp(`(^##\\s+${escapeRegExp(title)}\\s*$)([\\s\\S]*?)(?=^##\\s+|\\Z)`, "m");
}

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&");
}

export function writeTasksToMarkdown(tasks: Task[]) {
  if (!fs.existsSync(TASKS_MD_PATH)) return;
  let md = fs.readFileSync(TASKS_MD_PATH, "utf8");

  const byStatus: Record<TaskStatus, Task[]> = {
    BACKLOG: [],
    NOW: [],
    NEXT: [],
    LATER: [],
    INBOX: [],
    DONE: [],
  };
  for (const t of tasks) byStatus[t.status]?.push(t);

  (Object.keys(byStatus) as TaskStatus[]).forEach((status) => {
    const heading = statusToMdHeading[status];
    const list = byStatus[status]
      .sort((a, b) => a.order - b.order)
      .map((t) => `- ${status === "DONE" ? "[x]" : "[ ]"} \`${t.id}\` ${mdEscape(t.title)}`)
      .join("\n");
    const replacementBody = "\n" + (list ? list + "\n" : "-\n");

    const re = sectionRegex(heading);
    if (re.test(md)) {
      md = md.replace(re, `$1${replacementBody}`);
    } else {
      // append if missing
      md += `\n\n## ${heading}\n${replacementBody}`;
    }
  });

  fs.writeFileSync(TASKS_MD_PATH, md, "utf8");
}

export function seedFromMarkdownIfStoreEmpty(tasks: Task[]): Task[] {
  // Minimal: if store is empty and TASKS.md exists, import bullet lines.
  if (tasks.length) return tasks;
  if (!fs.existsSync(TASKS_MD_PATH)) return tasks;

  const md = fs.readFileSync(TASKS_MD_PATH, "utf8");
  const imported: Task[] = [];
  const statusOrder: TaskStatus[] = ["NOW", "NEXT", "LATER", "INBOX", "DONE", "BACKLOG"];

  const now = new Date().toISOString();
  for (const status of statusOrder) {
    const heading = statusToMdHeading[status];
    const re = sectionRegex(heading);
    const m = md.match(re);
    if (!m) continue;
    const body = m[2] || "";
    const lines = body
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.startsWith("-") && !l.startsWith("---"));

    for (const line of lines) {
      const checked = /^[-*]\s*\[[xX]\]/.test(line);
      let rest = line.replace(/^[-*]\s*(\[[ xX]\]\s*)?/, "").trim();
      if (!rest || rest === "-") continue;
      // Optional leading `id` in backticks for agent reference (e.g. `td-001` Title)
      const idMatch = rest.match(/^`([^`]+)`\s+(.*)$/);
      const id = idMatch ? idMatch[1] : cryptoRandomId();
      const title = idMatch ? idMatch[2].trim() : rest;
      if (!title) continue;
      imported.push({
        id,
        title,
        status: checked ? "DONE" : status,
        order: imported.filter((t) => t.status === (checked ? "DONE" : status)).length,
        important: false,
        urgent: false,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  return imported;
}

function cryptoRandomId() {
  // Node 18+ has crypto.randomUUID
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const crypto = require("crypto");
  return crypto.randomUUID();
}
