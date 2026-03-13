# MEMORY_BANK

## Product conventions

- WOWFLOW branding is centralized in `src/lib/brand.ts`.
- Governance metadata lives under `task.governance`.
- Gate advancement is controlled by evidence prerequisites and API validation.
- Approval records are append-only and stored in `task.governance.approvals`.

## Design conventions

- Glass surfaces rely on semantic tokens in `src/app/globals.css`.
- Wordmark must remain split:
  - WOW = black text on yellow background
  - FLOW = white text on black background

## Operational assumptions

- Local-first persistence remains `tasks.json` plus `TASKS.md`.
- Supabase mode is optional and enabled by `TASKS_SOURCE=supabase`.
- Governance page (`/governance`) is the canonical portfolio overview.
