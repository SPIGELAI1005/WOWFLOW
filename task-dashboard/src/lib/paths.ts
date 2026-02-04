import fs from "fs";
import path from "path";

// NOTE: For local/dev this reads from your OpenClaw workspace.
// On Vercel (serverless) filesystem writes are not persistent.

function resolveWorkspace(): string {
  const env = process.env.OPENCLAW_WORKSPACE;
  if (env) return path.resolve(env);
  const cwd = process.cwd();
  const inCwd = path.join(cwd, "tasks.json");
  if (fs.existsSync(inCwd)) return cwd;
  const parent = path.resolve(cwd, "..");
  const inParent = path.join(parent, "tasks.json");
  if (fs.existsSync(inParent)) return parent;
  return cwd;
}

export const OPENCLAW_WORKSPACE = resolveWorkspace();

export const TASKS_MD_PATH = path.join(OPENCLAW_WORKSPACE, "TASKS.md");
export const TASKS_JSON_PATH = path.join(OPENCLAW_WORKSPACE, "tasks.json");
