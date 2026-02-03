# COFE Task Dashboard

Next.js dashboard to visualize and reorganize tasks.

## Features
- Board view (INBOX / NOW / NEXT / LATER)
- Eisenhower matrix
- Simple Gantt view
- Theme toggle (Auto / Light / Dark)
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

Open http://localhost:3000

## Notes about Vercel

Vercel serverless filesystem writes are **not persistent**.
- Read-only dashboards work fine.
- For write-back on Vercel you’ll want an external store (Vercel KV / Postgres / GitHub API / etc.).

We’ll stay local-first, then pick the right persistence strategy for deployment.
