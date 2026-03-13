# DECISIONS

## 2026-03-13 - Centralized WOWFLOW branding

- Decision: replace distributed hardcoded names with `src/lib/brand.ts` and `BrandWordmark`.
- Rationale: avoid drift, enforce exact WOW/FLOW visual treatment, simplify future rebrands.
- Impact: layout, navbar, middleware, and Coffee Talk labels now use shared constants.

## 2026-03-13 - Governance lifecycle embedded in task model

- Decision: store lifecycle metadata inside `task.governance`.
- Rationale: keep compatibility with existing app pages while enabling full governance features.
- Impact: API schema and UI components now handle gate states, evidence, and approvals.

## 2026-03-13 - API-level governance controls

- Decision: enforce zod validation and gate constraints at `/api/tasks`.
- Rationale: prevent invalid client writes and ensure governance discipline independent of UI.
- Impact: invalid payloads or blocked gate transitions return `400` with explicit errors.
