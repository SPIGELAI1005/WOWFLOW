import fs from "fs";
import path from "path";
import { WOWFLOW_BRAND } from "./brand";

// NOTE: For local/dev this reads from your WOWFLOW workspace.
// On Vercel (serverless) filesystem writes are not persistent.

function resolveWorkspace(): string {
  // 1. Environment variable override
  const env =
    process.env[WOWFLOW_BRAND.workspaceEnvKey] ??
    process.env[WOWFLOW_BRAND.legacyWorkspaceEnvKey];
  if (env) return path.resolve(env);

  // 2. Try process.cwd() (works locally and on Vercel with correct Root Directory)
  const cwd = process.cwd();
  const inCwd = path.join(cwd, "tasks.json");
  if (fs.existsSync(inCwd)) return cwd;

  // 3. Try parent of cwd (for monorepo where tasks.json is at repo root)
  const parent = path.resolve(cwd, "..");
  const inParent = path.join(parent, "tasks.json");
  if (fs.existsSync(inParent)) return parent;

  // 4. Try __dirname-based paths (for Vercel serverless)
  //    __dirname points to the compiled file location
  const possibleRoots = [
    path.resolve(__dirname, ".."),           // lib/../ = src
    path.resolve(__dirname, "..", ".."),     // lib/../../ = task-dashboard
    path.resolve(__dirname, "..", "..", ".."), // one more level up
  ];
  for (const root of possibleRoots) {
    const candidate = path.join(root, "tasks.json");
    if (fs.existsSync(candidate)) return root;
  }

  // Fallback
  return cwd;
}

export const WOWFLOW_WORKSPACE = resolveWorkspace();

export const TASKS_MD_PATH = path.join(WOWFLOW_WORKSPACE, "TASKS.md");
export const TASKS_JSON_PATH = path.join(WOWFLOW_WORKSPACE, "tasks.json");
