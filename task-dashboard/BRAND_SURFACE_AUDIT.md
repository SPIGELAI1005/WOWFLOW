# WOWFLOW Brand Surface Audit

## UI and metadata touchpoints

- `src/app/layout.tsx` - app metadata title/description.
- `src/components/Navbar.tsx` - primary product name and navigation subtitle.
- `src/components/coffee-talk/CoffeeTalkDayHeader.tsx` - page subtitle and hero heading behavior.
- `src/components/coffee-talk/CoffeeTalkSection.tsx` - AI assistant action labels.
- `src/components/coffee-talk/CoffeeTalkItemRow.tsx` - assistant badge label.
- `src/app/globals.css` - brand visual tokens and title color helpers.
- `middleware.ts` - basic auth realm branding.

## Storage and key migration touchpoints

- `src/components/ThemeToggle.tsx` - legacy key `cofe-theme`.
- `src/components/CommandPalette/CommandPalette.tsx` - legacy key `cofe-theme`.
- `src/context/FilterContext.tsx` - legacy key `cofe-filters`.
- `src/components/CollapsibleFilter.tsx` - legacy key `cofe-filter-panel-open`.
- `src/components/CollapsibleNavSidebar.tsx` - legacy key `cofe-nav-sidebar-open`.
- `src/components/ProjectFilter.tsx` - legacy key `cofe-project-filter`.
- `src/lib/savedViews.ts` - legacy keys `cofe-saved-views`, `cofe-last-view-id`.

## Data generation and markdown touchpoints

- `src/lib/coffeeTalkAI.ts` - assistant naming/comments and generated item metadata.
- `src/lib/coffeeTalkMarkdownSync.ts` - generated footer and assistant badge text.
- `src/lib/supabaseCoffeeTalk.ts` - generated footer text.
- `README.md` - product naming and user-facing framing.

## Path and environment touchpoints

- `src/lib/paths.ts` - environment variable currently named `OPENCLAW_WORKSPACE`.

## Asset touchpoints

- `src/components/Navbar.tsx` references `/logo.jpg` (missing in `public`).
- `src/components/coffee-talk/CoffeeTalkDayHeader.tsx` references `/coffee-talk-logo.png` (missing in `public`).
- `public` currently lacks branded WOWFLOW wordmark asset set.

## Required rebrand actions

1. Introduce shared brand constants and a reusable WOWFLOW segmented wordmark component.
2. Replace OpenClaw/COFE strings with WOWFLOW naming in UI and generated markdown.
3. Add migration-safe localStorage helpers to preserve existing user preferences.
4. Introduce WOWFLOW token set for split wordmark colors and glass layers.
5. Remove dependency on missing image assets or replace with approved WOWFLOW assets.
