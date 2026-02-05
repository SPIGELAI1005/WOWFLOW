import { NextResponse } from "next/server";
import { readStore, writeStore, normalizeOrders } from "@/lib/store";
import { seedFromMarkdownIfStoreEmpty, writeTasksToMarkdown } from "@/lib/markdownSync";
import { fetchSupabaseTasks, saveSupabaseTasks } from "@/lib/supabase";
import { TaskStore } from "@/lib/types";

function isGithubMode() {
  // Option A: Vercel reads tasks from a GitHub raw URL (read-only)
  // Enable via env on Vercel: TASKS_SOURCE=github
  // Provide URL via: TASKS_GITHUB_RAW_URL=https://raw.githubusercontent.com/<owner>/<repo>/<branch>/tasks.json
  return process.env.TASKS_SOURCE === "github";
}

function isSupabaseMode() {
  // Option B: Vercel reads/writes tasks from Supabase (full CRUD)
  // Enable via env on Vercel: TASKS_SOURCE=supabase
  // Provide: SUPABASE_URL and SUPABASE_ANON_KEY
  return process.env.TASKS_SOURCE === "supabase";
}

async function fetchGithubStore(): Promise<TaskStore> {
  const url = process.env.TASKS_GITHUB_RAW_URL;
  if (!url) throw new Error("TASKS_GITHUB_RAW_URL is not set");

  const res = await fetch(url, {
    // Always fetch fresh so your phone sees changes as soon as GitHub updates.
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch tasks from GitHub: ${res.status} ${res.statusText}`);

  const json = (await res.json()) as TaskStore;
  if (!json || json.version !== 1 || !Array.isArray(json.tasks)) {
    throw new Error("Invalid TaskStore payload from GitHub");
  }
  return json;
}

export async function GET() {
  try {
    // Option A: GitHub mode (read-only)
    if (isGithubMode()) {
      const store = await fetchGithubStore();
      return NextResponse.json(store);
    }

    // Option B: Supabase mode (full CRUD)
    if (isSupabaseMode()) {
      const tasks = await fetchSupabaseTasks();
      const store: TaskStore = {
        version: 1,
        updatedAt: new Date().toISOString(),
        tasks,
      };
      return NextResponse.json(store);
    }

    // Default: File-based storage (local development)
    const store = readStore();
    const seeded = seedFromMarkdownIfStoreEmpty(store.tasks);
    if (seeded.length && store.tasks.length === 0) {
      store.tasks = seeded;
      writeStore(store);
    }
    // Keep TASKS.md in sync when tasks are read (e.g. after agent edits tasks.json)
    writeTasksToMarkdown(store.tasks);
    return NextResponse.json(store);
  } catch (err) {
    console.error("[GET /api/tasks]", err);
    return NextResponse.json(
      { version: 1, updatedAt: new Date().toISOString(), tasks: [] },
      { status: 200 }
    );
  }
}

export async function PUT(req: Request) {
  // GitHub mode is read-only
  if (isGithubMode()) {
    return NextResponse.json(
      {
        error:
          "Read-only mode: tasks are loaded from GitHub on Vercel. Update tasks by committing to the repo (or switch storage mode).",
      },
      { status: 405 }
    );
  }

  const incoming = (await req.json()) as TaskStore;
  if (!incoming || incoming.version !== 1 || !Array.isArray(incoming.tasks)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const normalizedTasks = normalizeOrders(incoming.tasks).map((t) => ({
    ...t,
    updatedAt: new Date().toISOString(),
  }));

  const store: TaskStore = {
    version: 1,
    updatedAt: new Date().toISOString(),
    tasks: normalizedTasks,
  };

  // Option B: Supabase mode (full CRUD)
  if (isSupabaseMode()) {
    try {
      await saveSupabaseTasks(normalizedTasks);
      return NextResponse.json(store);
    } catch (err) {
      console.error("[PUT /api/tasks] Supabase error:", err);
      return NextResponse.json(
        { error: "Failed to save tasks to Supabase" },
        { status: 500 }
      );
    }
  }

  // Default: File-based storage (local development)
  writeStore(store);
  writeTasksToMarkdown(store.tasks);
  return NextResponse.json(store);
}
