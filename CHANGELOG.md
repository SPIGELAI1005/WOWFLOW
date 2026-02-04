# Changelog

All notable changes to the Task Dashboard and OPENCLAW_CO_FE_X repo.

## [Unreleased]

### Task Dashboard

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

---

## Previous work (summary)
- Eisenhower Matrix: 2×2 layout, drag-and-drop, expand/collapse quadrants.
- Gantt: Full-year timeline, Day/Week/Month zoom, sticky column, today line, weekend shading, draggable/resizable bars, row virtualization.
- Kanban: Backlog section added (right of Done). App/subtitle names set to CO:FE(X) // Task Dashboard, Gantt Chart, Kanban List.
- Navbar: Floating, frozen-glass style; filter section aligned with chart where applicable.
