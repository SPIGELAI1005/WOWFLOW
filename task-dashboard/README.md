# WOWFLOW Governance Dashboard

Next.js governance dashboard to collect ideas, evaluate business value, run approval gates, and track delivery.

## Features
- Governance overview (`/governance`) for Gate1..Gate6 progress, scoring, and approval history
- Board view (INBOX / NOW / NEXT / LATER / DONE / BACKLOG)
- Eisenhower matrix
- Simple Gantt view
- Theme toggle (Auto / Light / Dark)
- WOWFLOW branded split wordmark (`WOW` black/yellow, `FLOW` white/black)
- **Syncs both**:
  - `tasks.json` (structured source of truth)
  - `TASKS.md` (human-readable mirror)

## Local dev

1) Copy env:
```bash
copy .env.local.example .env.local
```

2) Run:
```bash
npm install
npm run dev
```

Open http://localhost:3000 (or the configured local port).

## Deploying on Vercel (fix 404 NOT_FOUND)

The Next.js app lives in **`task-dashboard/`**, not the repo root. Vercel must use this folder as the project root.

### Step 1: Set Root Directory

1. Open [Vercel Dashboard](https://vercel.com/dashboard) → your project.
2. Go to **Settings** → **General**.
3. Find **Root Directory** → click **Edit**.
4. Enter exactly: **`task-dashboard`** (no leading or trailing slash).
5. Click **Save**.

### Step 2: Redeploy with clean cache

1. Go to **Deployments**.
2. Open the **…** menu on the latest deployment.
3. Click **Redeploy**.
4. Check **Clear build cache and redeploy**, then confirm.

### Step 3: Clear Output Directory (fix “No Output Directory named public”)

If the build succeeds but you see **Error: No Output Directory named "public" found**:

1. Go to **Settings** → **Build & Development** (or **General**).
2. Find **Output Directory** (or **Build Output Directory**).
3. **Leave it empty** or clear any value (e.g. `public`). Next.js uses `.next` automatically; do not set Output Directory for this project.
4. Save and redeploy.

### Step 4: If you still get 404

- **Check the build**: Open the latest deployment → **Building** / **Build Logs**. The build must finish with “Build Completed”. If it failed (e.g. missing `package.json`), Root Directory is not applied or is wrong.
- **Re-create the project**: Delete the Vercel project and **Import** the repo again. When asked for “Root Directory” or “Project directory”, choose **`task-dashboard`** so the app is detected correctly from the start.
- **Confirm the value**: In Settings → General, Root Directory must be exactly `task-dashboard` (not `./task-dashboard` or `/task-dashboard`).

If Root Directory is left blank, Vercel builds from the repo root (no Next.js app there) and every request returns **404 NOT_FOUND**.

## Notes about Vercel

Vercel serverless filesystem writes are **not persistent**.
- Read-only dashboards work fine.
- For write-back on Vercel you’ll want an external store (Vercel KV / Postgres / GitHub API / etc.).

### Option A (recommended for now): GitHub-backed tasks (read-only)

To view tasks on your phone via the deployed app, set these env vars in Vercel:

- `TASKS_SOURCE=github`
- `TASKS_GITHUB_RAW_URL=https://raw.githubusercontent.com/SPIGELAI1005/OPENCLAW_CO_FE_X/main/tasks.json`

Then redeploy.

How updates appear:
- You (or I) update `tasks.json` in GitHub (commit/PR)
- Vercel redeploys
- The app loads the latest tasks from the raw GitHub URL

> In GitHub mode, `/api/tasks` is read-only. Editing tasks in the UI will be disabled later (Option B = KV/Postgres).

We’ll stay local-first, then pick the right persistence strategy for deployment.
