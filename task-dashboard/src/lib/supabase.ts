import { createClient } from "@supabase/supabase-js";
import type { Task } from "./types";

// Database row type (snake_case to match Supabase table)
interface TaskRow {
  id: string;
  title: string;
  notes: string | null;
  status: string;
  order: number;
  important: boolean;
  urgent: boolean;
  start_at: string | null;
  due_at: string | null;
  project: string | null;
  tags: string[] | null;
  created_at: string;
  updated_at: string;
}

// Create Supabase client (server-side only)
function getSupabaseClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_ANON_KEY environment variables");
  }

  return createClient(url, key);
}

// Convert database row to Task type
function rowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    notes: row.notes ?? undefined,
    status: row.status as Task["status"],
    order: row.order,
    important: row.important,
    urgent: row.urgent,
    startAt: row.start_at ?? undefined,
    dueAt: row.due_at ?? undefined,
    project: row.project ?? undefined,
    tags: row.tags ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Convert Task to database row
function taskToRow(task: Task): TaskRow {
  return {
    id: task.id,
    title: task.title,
    notes: task.notes ?? null,
    status: task.status,
    order: task.order,
    important: task.important,
    urgent: task.urgent,
    start_at: task.startAt ?? null,
    due_at: task.dueAt ?? null,
    project: task.project ?? null,
    tags: task.tags ?? null,
    created_at: task.createdAt,
    updated_at: task.updatedAt,
  };
}

// Fetch all tasks from Supabase
export async function fetchSupabaseTasks(): Promise<Task[]> {
  const supabase = getSupabaseClient();

  const { data, error } = await supabase
    .from("tasks")
    .select("*")
    .order("order", { ascending: true });

  if (error) {
    throw new Error(`Failed to fetch tasks from Supabase: ${error.message}`);
  }

  return (data as TaskRow[]).map(rowToTask);
}

// Save tasks to Supabase (upsert all, delete removed)
export async function saveSupabaseTasks(tasks: Task[]): Promise<void> {
  const supabase = getSupabaseClient();

  // Get current task IDs from database
  const { data: existingRows, error: fetchError } = await supabase
    .from("tasks")
    .select("id");

  if (fetchError) {
    throw new Error(`Failed to fetch existing tasks: ${fetchError.message}`);
  }

  const existingIds = new Set((existingRows as { id: string }[]).map((r) => r.id));
  const incomingIds = new Set(tasks.map((t) => t.id));

  // Find IDs to delete (exist in DB but not in incoming)
  const idsToDelete = [...existingIds].filter((id) => !incomingIds.has(id));

  // Delete removed tasks
  if (idsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from("tasks")
      .delete()
      .in("id", idsToDelete);

    if (deleteError) {
      throw new Error(`Failed to delete tasks: ${deleteError.message}`);
    }
  }

  // Upsert all incoming tasks
  if (tasks.length > 0) {
    const rows = tasks.map(taskToRow);
    const { error: upsertError } = await supabase
      .from("tasks")
      .upsert(rows, { onConflict: "id" });

    if (upsertError) {
      throw new Error(`Failed to upsert tasks: ${upsertError.message}`);
    }
  }
}
