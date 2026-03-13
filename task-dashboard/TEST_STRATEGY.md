# TEST_STRATEGY

## Functional checks

- Governance page load, filtering, and task selection.
- Gate progression with and without required evidence.
- Approval creation with required fields and immutable history behavior.
- Rebrand consistency across app shell and Coffee Talk.

## Regression checks

- Kanban, matrix, and gantt still operate with governance-extended tasks.
- Legacy localStorage values migrate to WOWFLOW keys.
- API remains compatible with existing stores and optional Supabase mode.

## Security and compliance checks

- Invalid governance payloads are rejected by API schema validation.
- Blocking decisions prevent execution statuses.
- Middleware auth realm and transport behavior remain valid.

## Release evidence

- Lint, typecheck, and build successful.
- Manual smoke pass for `/`, `/matrix`, `/gantt`, `/coffee-talk`, `/governance`.
