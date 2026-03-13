import { NextResponse } from "next/server";
import { readStore, writeStore, normalizeOrders } from "@/lib/store";
import { seedFromMarkdownIfStoreEmpty, writeTasksToMarkdown } from "@/lib/markdownSync";
import { fetchSupabaseTasks, saveSupabaseTasks } from "@/lib/supabase";
import { TaskStore } from "@/lib/types";
import { createDefaultGovernanceLifecycle, withGovernance, canAdvanceGate, shouldBlockByDecision } from "@/lib/governance";
import { z } from "zod";

const gateSchema = z.enum(["GATE_1", "GATE_2", "GATE_3", "GATE_4", "GATE_5", "GATE_6"]);
const decisionSchema = z.enum(["PROCEED", "HOLD", "REFINE", "REJECT", "ESCALATE"]);

const approvalSchema = z.object({
  id: z.string().min(3),
  gate: gateSchema,
  decision: decisionSchema,
  approverRole: z.string().min(2),
  approverName: z.string().min(2),
  rationale: z.string().min(3),
  createdAt: z.string().datetime(),
});

const evaluationSchema = z.object({
  strategicFit: z.number().int().min(1).max(5),
  replacementValue: z.number().int().min(1).max(5),
  businessCaseImpact: z.number().int().min(1).max(5),
  dataComplianceReadiness: z.number().int().min(1).max(5),
  operationalViability: z.number().int().min(1).max(5),
});

const evidenceSchema = z.object({
  ownerNominated: z.boolean(),
  architectureFitConfirmed: z.boolean(),
  dataClassificationCompleted: z.boolean(),
  legalSecurityReviewed: z.boolean(),
  testEvidenceReady: z.boolean(),
  supportModelDefined: z.boolean(),
});

const governanceSchema = z.object({
  businessCapability: z.string().optional(),
  epic: z.string().optional(),
  feature: z.string().optional(),
  userStory: z.string().optional(),
  painPoint: z.string().optional(),
  replacementTarget: z.string().optional(),
  expectedImpact: z.string().optional(),
  targetUsers: z.string().optional(),
  locations: z.string().optional(),
  riskLevel: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]),
  currentGate: gateSchema,
  evaluation: evaluationSchema,
  evidence: evidenceSchema,
  approvals: z.array(approvalSchema),
  gateUpdatedAt: z.string().datetime(),
});

const taskSchema = z.object({
  id: z.string().min(3),
  title: z.string().min(1),
  notes: z.string().optional(),
  status: z.enum(["BACKLOG", "INBOX", "NOW", "NEXT", "LATER", "DONE"]),
  order: z.number().int().min(0),
  important: z.boolean(),
  urgent: z.boolean(),
  startAt: z.string().optional(),
  dueAt: z.string().optional(),
  project: z.string().optional(),
  tags: z.array(z.string()).optional(),
  governance: governanceSchema.optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

const taskStoreSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string().datetime(),
  tasks: z.array(taskSchema),
});

function normalizeStore(store: TaskStore): TaskStore {
  return {
    ...store,
    tasks: store.tasks.map((task) => withGovernance(task)),
  };
}

function assertGovernanceRules(store: TaskStore): string | null {
  for (const task of store.tasks) {
    const governance = task.governance ?? createDefaultGovernanceLifecycle();
    const latestDecision = governance.approvals[governance.approvals.length - 1]?.decision;
    if (latestDecision && shouldBlockByDecision(latestDecision) && task.status !== "BACKLOG")
      return `Task ${task.id} has a blocking governance decision and must stay in BACKLOG`;
    if (governance.currentGate !== "GATE_6" && !canAdvanceGate(governance)) {
      const incompleteButInExecution = task.status === "NOW" || task.status === "NEXT" || task.status === "DONE";
      if (incompleteButInExecution)
        return `Task ${task.id} cannot enter execution statuses before mandatory gate evidence is complete`;
    }
  }
  return null;
}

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
      const store = normalizeStore(await fetchGithubStore());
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
      return NextResponse.json(normalizeStore(store));
    }

    // Default: File-based storage (local development)
    const store = normalizeStore(readStore());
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
  const parsed = taskStoreSchema.safeParse(incoming);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload", details: parsed.error.issues }, { status: 400 });
  }

  const normalizedTasks = normalizeOrders(parsed.data.tasks.map((task) => withGovernance(task))).map((t) => ({
    ...t,
    updatedAt: new Date().toISOString(),
  }));

  const store: TaskStore = {
    version: 1,
    updatedAt: new Date().toISOString(),
    tasks: normalizedTasks,
  };

  const governanceViolation = assertGovernanceRules(store);
  if (governanceViolation) {
    return NextResponse.json({ error: governanceViolation }, { status: 400 });
  }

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
