# Memory Bank – OPENCLAW CO FE X

Project context and conventions for the Task Dashboard and related tooling.

## Project overview
- **Repo**: OPENCLAW_CO_FE_X – Task Dashboard (Next.js), local-first, iOS/liquid-glass UI.
- **App name**: CO:FE(X) // OpenClaw Task Dashboard for George.
- **Views**: Coffee Talk (`/coffee-talk`), Kanban List (`/`), Eisenhower Matrix (`/matrix`), Gantt Chart (`/gantt`).
- **Stack**: Next.js App Router, React, TypeScript, Tailwind-style CSS (globals.css), FilterContext for filters/saved views, Supabase for persistence.

## Task Dashboard conventions
- **Navbar**: Fixed, floating, glassmorphism (backdrop-filter). **No left sidebar**; nav is in the header. Order: brand (logo + app name + subtitle) → **search/command field** → **nav links** (Kanban List, Eisenhower Matrix, Gantt Chart) → ThemeToggle. Nav links sit **between** search and mode button. At ≤1024px nav links show abbreviations (KL, EM, GC); header stays single row (`flex-wrap: nowrap`), brand can truncate. `overflow: visible` so the command palette dropdown is not clipped. **Mobile (≤768px)**: Hamburger toggles slide-down panel (search, links, theme); backdrop + Escape closes; link click closes and navigates. App name truncates with ellipsis on small screens.
- **Command palette**: Dropdown below the navbar search input (not a full-screen modal). Opened by focus/click on search or Ctrl/Cmd+K. Owned by Navbar (state: open, query; input ref; registerKeyHandler for keyboard). Styled with glassmorphism, high z-index (9999), positioned under the search wrap.
- **Search field**: White background, blue (accent) border and light blue tint when focused. Width 50% larger than original (330px desktop, 240px mobile); height unchanged (40px, original padding).
- **Filter panel alignment**: Filter section and main content (Kanban columns, matrix quadrants, Gantt) align at the **same top level** on all pages. `pageWithFilter` uses `align-items: flex-start` so the filter is not taller than content. Kanban: no top margin on board carousel. Matrix: toolbar above, then one row with quadrants + filter (`.matrixPageLayout`). Gantt: chart + filter row with flex-start.
- **Scrollbars**: Theme-aware (light/dark) scrollbars app-wide via CSS variables (`--scrollbar-track`, `--scrollbar-thumb`, etc.) and Webkit/Firefox styling; rounded, 10px; accent on active/drag; respects `prefers-reduced-motion`.
- **FilterContext**: Wraps app in layout; provides filters, saved views, applySavedView. Used by CommandPalette, FilterBar, FilterPanelContent, pages.
- **Tasks**: Fetched/updated via `/api/tasks` (GET/PUT). Types and store in `lib/types`, `lib/taskUtils`, etc.
- **Styling**: Prefer CSS in `globals.css` with BEM-like class names. Dark theme: `html[data-theme="dark"]` and `@media (prefers-color-scheme: dark)` as **separate** rules (no comma between selector and `@media`).
- **Gantt**: Day/Week/Month zoom, sticky left column, today line, weekend shading, draggable/resizable bars, row virtualization.
- **Eisenhower Matrix**: 2×2 quadrants, drag-and-drop, expand/collapse. Kanban has a Backlog section (right of Done).
- **Coffee Talk**: Daily reflection page at `/coffee-talk`. 7 sections (TOP To-Do's, TOP News, TOP Business Ideas, My Projects, My Achievements, How to Improve, Lessons Learned). Header with OpenClaw image (CSS mask gradient), typewriter title animation cycling through fun variants with colored words (white/red/silver). Sections use same liquid glass styling as other pages. Data stored in localStorage + synced to Supabase. Local `.md` files in `/coffee-talk/` folder stay in sync (TOP_TODOS.md, TOP_NEWS.md, etc.). Archive drawer for past days. "Ask OpenClaw" button per section (mock AI adapter).

## Code style (from user rules)
- TypeScript, functional components, interfaces over types, no enums (use maps).
- Shadcn/Radix/Tailwind; mobile-first; minimize `use client`; favor RSC and Suspense.
- nuqs for URL state where applicable.

## Repo / deployment
- GitHub: https://github.com/SPIGELAI1005/OPENCLAW_CO_FE_X
- Task Dashboard lives in `task-dashboard/` (Next.js app). Root has PROJECTS.md, TASKS.md, tasks.json, templates.
