import { NextResponse } from "next/server";
import { readStore, writeStore, normalizeOrders } from "@/lib/store";
import { seedFromMarkdownIfStoreEmpty, writeTasksToMarkdown } from "@/lib/markdownSync";
import { TaskStore } from "@/lib/types";

export async function GET() {
  const store = readStore();
  const seeded = seedFromMarkdownIfStoreEmpty(store.tasks);
  if (seeded.length && store.tasks.length === 0) {
    store.tasks = seeded;
    writeStore(store);
  }
  return NextResponse.json(store);
}

export async function PUT(req: Request) {
  const incoming = (await req.json()) as TaskStore;
  if (!incoming || incoming.version !== 1 || !Array.isArray(incoming.tasks)) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const store: TaskStore = {
    version: 1,
    updatedAt: new Date().toISOString(),
    tasks: normalizeOrders(incoming.tasks).map((t) => ({
      ...t,
      updatedAt: new Date().toISOString(),
    })),
  };

  writeStore(store);
  writeTasksToMarkdown(store.tasks);
  return NextResponse.json(store);
}
