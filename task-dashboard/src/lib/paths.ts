import path from "path";

// NOTE: For local/dev this reads from your OpenClaw workspace.
// On Vercel (serverless) filesystem writes are not persistent.

export const OPENCLAW_WORKSPACE =
  process.env.OPENCLAW_WORKSPACE || process.cwd();

export const TASKS_MD_PATH = path.join(OPENCLAW_WORKSPACE, "TASKS.md");
export const TASKS_JSON_PATH = path.join(OPENCLAW_WORKSPACE, "tasks.json");
