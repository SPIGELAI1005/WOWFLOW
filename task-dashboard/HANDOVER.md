# HANDOVER

## Where to continue

- Brand configuration: `src/lib/brand.ts`
- Governance domain logic: `src/lib/governance.ts`
- Governance UI: `src/app/governance/page.tsx`
- API validation and controls: `src/app/api/tasks/route.ts`
- Global design tokens and WOWFLOW wordmark styles: `src/app/globals.css`

## Operating checklist for successor

1. Run `npm install`.
2. Run `npm run lint`, `npm run typecheck`, and `npm run build`.
3. Manually verify governance workflows in `/governance`.
4. Confirm task persistence and markdown sync behavior.
5. Update `PROJECT_STATUS.md`, `CHANGELOG.md`, and `DECISIONS.md` for any new release.

## Known caveats

- Legacy records may still contain `openclaw` creator values in Coffee Talk content.
- Approval audit export is not yet implemented.
- Governance edits currently save on each field change.
