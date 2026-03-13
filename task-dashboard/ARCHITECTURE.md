# ARCHITECTURE

## Solution structure

- Frontend: Next.js App Router pages in `src/app`.
- UI components: reusable components in `src/components`.
- Domain logic: task, governance, and utilities in `src/lib`.
- API layer: route handlers in `src/app/api`.
- Persistence:
  - default: local file-based `tasks.json`
  - optional: Supabase-backed mode

## Governance data flow

1. User updates idea/governance data in `/governance`.
2. Client updates task model and persists via `PUT /api/tasks`.
3. API validates schema and governance rules, then writes store.
4. Kanban, matrix, and gantt consume the same normalized task payload.

## Approval model

- Gate states: `GATE_1` to `GATE_6`.
- Decision records include role, name, rationale, and timestamp.
- Blocking decisions (`HOLD`, `REJECT`, `ESCALATE`) prevent non-backlog execution.
