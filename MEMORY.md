# Memory Bank – OPENCLAW CO FE X

Project context and conventions for the Task Dashboard and related tooling.

## Project overview
- **Repo**: OPENCLAW_CO_FE_X – Task Dashboard (Next.js), local-first, iOS/liquid-glass UI.
- **App name**: CO:FE(X) // OpenClaw Task Dashboard for George.
- **Views**: Kanban List (`/`), Eisenhower Matrix (`/matrix`), Gantt Chart (`/gantt`).
- **Stack**: Next.js App Router, React, TypeScript, Tailwind-style CSS (globals.css), FilterContext for filters/saved views.

## Task Dashboard conventions
- **Navbar**: Fixed, floating, glassmorphism (backdrop-filter). Contains brand, **search/command field** (left of Kanban link), nav links, ThemeToggle, extra slot. `overflow: visible` so the command palette dropdown is not clipped. **Mobile (≤768px)**: Hamburger button toggles a slide-down panel with the same nav content (search, links, theme, extra); backdrop + Escape closes it; links close menu on click. App name truncates with ellipsis on small screens.
- **Command palette**: Dropdown below the navbar search input (not a full-screen modal). Opened by focus/click on search or Ctrl/Cmd+K. Owned by Navbar (state: open, query; input ref; registerKeyHandler for keyboard). Styled with glassmorphism, high z-index (9999), positioned under the search wrap.
- **Search field**: White background, blue (accent) border and light blue tint when focused. Width 50% larger than original (330px desktop, 240px mobile); height unchanged (40px, original padding).
- **FilterContext**: Wraps app in layout; provides filters, saved views, applySavedView. Used by CommandPalette, FilterBar, FilterPanelContent, pages.
- **Tasks**: Fetched/updated via `/api/tasks` (GET/PUT). Types and store in `lib/types`, `lib/taskUtils`, etc.
- **Styling**: Prefer CSS in `globals.css` with BEM-like class names. Dark theme: `html[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` as **separate** rules (no comma between selector and `@media`).
- **Gantt**: Day/Week/Month zoom, sticky left column, today line, weekend shading, draggable/resizable bars, row virtualization.
- **Eisenhower Matrix**: 2×2 quadrants, drag-and-drop, expand/collapse. Kanban has a Backlog section (right of Done).

## Code style (from user rules)
- TypeScript, functional components, interfaces over types, no enums (use maps).
- Shadcn/Radix/Tailwind; mobile-first; minimize `use client`; favor RSC and Suspense.
- nuqs for URL state where applicable.

## Repo / deployment
- GitHub: https://github.com/SPIGELAI1005/OPENCLAW_CO_FE_X
- Task Dashboard lives in `task-dashboard/` (Next.js app). Root has PROJECTS.md, TASKS.md, tasks.json, templates.
