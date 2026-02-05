# Changelog

All notable changes to the Task Dashboard and OPENCLAW_CO_FE_X repo.

## [Unreleased]

### Task Dashboard

#### Coffee Talk Page (NEW)
- **New route**: `/coffee-talk` – Daily reflection and planning hub between user and OpenClaw AI.
- **7 sections**: TOP To-Do's, TOP News, TOP Business Ideas, My Projects, My Achievements, How to Improve, Lessons Learned.
- **Layout**: 2-column grid on desktop (3 sections left, 3 sections right), Lessons Learned spans full width below. Single column on mobile.
- **Header with image**: OpenClaw logo on left with CSS mask gradient fade-out; title, subtitle, date nav, and archive button on right.
- **Typewriter title animation**: Title cycles through fun variants (COFFEE TALK, CO:FE(X), COFFEE FEDERATION X, LOBSTER TALK, etc.) with typing/erasing effect and blinking cursor.
- **Title colors**: First word white, second word red (#ff3b30), third word+ silver/grey.
- **Minimalist icons**: Section icons use geometric symbols (◇ ○ ▸ □ ◆ △ ▽) instead of emojis; action buttons use SVG icons.
- **Liquid glass sections**: Same glassmorphism styling as Kanban/Matrix; hover lifts sections with accent border.
- **Archive drawer**: Slide-out panel showing past days with preview stats.
- **Item CRUD**: Add, edit, delete items inline; creator badges ("You" / "OpenClaw").
- **"Ask OpenClaw" button**: Per-section AI suggestion trigger (mock adapter).
- **Daily bootstrap**: Auto-creates today's day with tasks (NOW, due today, urgent) and active projects.
- **Supabase integration**: Coffee Talk data syncs to Supabase `coffee_talk_days` table.
- **Local markdown files**: 7 `.md` files in `/coffee-talk/` folder (TOP_TODOS.md, TOP_NEWS.md, etc.) stay in sync with data, similar to TASKS.md.
- **Theme support**: Header and all elements adapt to light/dark/auto mode.

#### Navigation (header only, no sidebar)
- **Left sidebar removed**: Menu moved back into the header. AppShell now has Navbar + app-body + app-main + container (no CollapsibleNavSidebar).
- **Nav links in header**: Kanban List, Eisenhower Matrix, Gantt Chart are in the navbar **between** the search field and the theme/mode button. Active route uses `navbarLinkActive` (accent background/border).
- **Responsive abbreviations**: At viewport ≤1024px (before hamburger at 768px), nav links show abbreviations: **KL** (Kanban List), **EM** (Eisenhower Matrix), **GC** (Gantt Chart). Full labels in `title` for tooltips.
- **Single-row header**: Header uses `flex-wrap: nowrap` so it never wraps to two rows; brand can truncate with ellipsis, search has `min-width: 0` to shrink, theme button and nav stay visible. “Source of truth” line is under the Kanban board on the home page.

#### Filter section alignment
- **Same level as content**: Filter panel and main content (Kanban columns, matrix quadrants, Gantt) align at the top on all pages. Container has no top padding; `app-main` padding-top sets the row; `pageWithFilter` uses `align-items: flex-start` so the filter does not stretch taller than content.
- **Kanban**: Removed `margin-top` from `.boardCarousel` (and responsive overrides) so board and filter share the same top line.
- **Matrix**: Toolbar (Clear filters, ★/! legend) is **above** a single row containing the 2×2 quadrants and the filter, so the filter aligns with the quadrant sections (`.matrixPageLayout` → toolbar, then `pageWithFilter` with matrix + filter).
- **Gantt**: Filter and chart row use `align-items: flex-start` so filter height matches content.

#### Scrollbars
- **Theme-aware scrollbars**: Global scrollbar styling matches selected mode (light/dark/auto). CSS variables: `--scrollbar-track`, `--scrollbar-thumb`, `--scrollbar-thumb-hover`, `--scrollbar-thumb-active` (accent when dragging). Set in `:root`, `html[data-theme="light"]`, and dark theme.
- **Webkit**: `*::-webkit-scrollbar` (10px), rounded track/thumb, padding via transparent border; hover/active use variables. Corner and `prefers-reduced-motion` (8px) supported.
- **Firefox**: `scrollbar-width: thin` and `scrollbar-color` on `html`. Command palette, `.grid4`, `.matrixGrid` use the same variables.

#### Command palette & navbar search
- **Command palette as dropdown**: Replaced full-screen modal with a dropdown panel that opens below the navbar search field. No overlay/backdrop; panel only.
- **Search in navbar**: “Search or run a command…” is an input in the header, placed to the **left** of the “Kanban List” link. Same row as nav links.
- **Open/close**: Dropdown opens on focus/click of the search input or Ctrl/Cmd+K (handled in Navbar). Closes on Escape or click outside (wrapper contains input + dropdown).
- **Keyboard**: Navbar input forwards key events to the palette when open (↑/↓, Enter) via `registerKeyHandler` so navigation and selection work from the search field.
- **Layout**: CommandPalette removed from root layout; rendered inside Navbar below the search input.

#### Dropdown styling & behavior
- **In front of content**: Navbar `overflow` set to `visible` and dropdown `z-index: 9999` so the list is not clipped and floats above page content.
- **Glassmorphism**: Dropdown panel uses semi-transparent background, `backdrop-filter` blur, border, and layered shadow; dark theme variants added.
- **List polish**: Refined item hover/selected (accent tint), scrollbar styling, header/footer borders for light and dark.
- **CSS fix**: Resolved “Invalid empty selector” build error by splitting `html[data-theme="dark"] .foo, @media (prefers-color-scheme: dark)` into separate rules (no comma between selector and `@media`).

#### Search field styling
- **Default**: White background (`#ffffff`), light border; dark theme uses near-white so the field stays “white”.
- **Active (focused)**: Blue accent border, light blue background tint, blue focus ring (box-shadow).
- **Size**: Width increased by 50% (330px desktop, 240px mobile); height unchanged (40px, original padding and font-size).

#### App name & mobile
- **App name**: Renamed to **CO:FE(X) // OpenClaw Task Dashboard for George** (layout metadata + navbar). Title truncates with ellipsis on small screens (max-width 180px at 640px).
- **Mobile optimization**: Body `-webkit-text-size-adjust: 100%`; touch targets ≥44–48px for nav links and theme; safe-area insets; full-width search in mobile menu.
- **Hamburger menu**: At viewport ≤768px, nav links are hidden and a hamburger button (44×44px, three bars) is shown. Click toggles a slide-down panel (glass style, max-height 80vh) with search, Kanban, Eisenhower Matrix, Gantt Chart, theme toggle, and extra slot. Backdrop click or Escape closes the menu; link click closes and navigates.

---

## Previous work (summary)
- Eisenhower Matrix: 2×2 layout, drag-and-drop, expand/collapse quadrants.
- Gantt: Full-year timeline, Day/Week/Month zoom, sticky column, today line, weekend shading, draggable/resizable bars, row virtualization.
- Kanban: Backlog section added (right of Done). App/subtitle names set to CO:FE(X) // OpenClaw Task Dashboard for George, Gantt Chart, Kanban List.
- Navbar: Floating, frozen-glass style; filter section aligned with chart where applicable.
