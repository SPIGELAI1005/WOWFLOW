# SECURITY

## Baseline controls

- No secrets in source code.
- Environment variables are required for external services.
- API payloads are validated before persistence.
- Basic auth middleware protects non-static routes.

## Data handling

- Governance metadata may include business-sensitive process information.
- Personal/confidential data must not be entered unless approved for processing.
- Approved hosting and data residency constraints must be followed in production.

## Dependency and supply-chain controls

- CI runs lint, type checks, build, and audit tasks.
- New dependencies must be approved and reviewed before productive use.

## Incident response

- Report functional/security issues to WOW support and project owners.
- Document root cause and mitigation in `DECISIONS.md` and backlog.
