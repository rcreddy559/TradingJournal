# Options Trading Roadmap Design

**Date:** 2026-09-02

## Goal

Turn `src/features/journal/components/roadmap/Options_Trading_Skills_and_Roadmap.html` into an integrated React page available from its own Trading Journal tab. Preserve the roadmap's educational content while matching the existing app shell, theme, accessibility, and responsive behavior.

## Approved direction

Convert the supplied HTML into a React page rather than embedding it in an iframe or rebuilding it from the syllabus model. This keeps the source content usable, gives the page normal SPA navigation and styling, and leaves a clean boundary for future progress tracking.

## Architecture

- Extend `AppView` with `ROADMAP`.
- Add a `Roadmap` item to the sidebar.
- Include `ROADMAP` in the deep-link/shortcut allowlist in `App.tsx`.
- Create `src/features/journal/pages/OptionsTradingRoadmapPage.tsx`.
- Split the page into focused React subcomponents at natural content boundaries: hero/overview, roadmap phases, skill cards, progression guidance, and resources.
- Add a roadmap stylesheet that uses existing app CSS variables and responsive conventions.
- Render the page from `JournalShell` when `ui.view === "ROADMAP"`.

The roadmap remains inside the journal feature and does not introduce cross-feature dependencies.

## Content and interaction

The page will retain the supplied roadmap hierarchy and meaningful copy while translating it to semantic React markup. Headings, lists, links, buttons, and collapsible phase sections will be keyboard accessible. The initial implementation is hybrid/read-only: it does not add completion state or mutate journal data, but phase and skill sections receive stable identifiers and component boundaries suitable for future locally persisted checklists.

The page must not use an iframe or unsafe HTML injection. Any external links from the source document will be reviewed and rendered as safe links with appropriate target/rel behavior.

## Data flow and storage

No new storage key, reducer action, or journal service method is needed for this phase. The page is static content rendered within the authenticated `JournalProvider`. Future progress can be added behind the roadmap component boundary and persisted through the existing user-scoped storage patterns.

## Error handling and accessibility

Static content should not silently fail or depend on network-loaded content. Google Fonts or other optional visual enhancements must not be required for the page to render. Use semantic landmarks, visible focus states inherited from or added to the roadmap stylesheet, sufficient color contrast in both themes, and responsive layouts for narrow screens.

## Validation

1. Run the existing production build to verify TypeScript and Vite integration.
2. Run the existing calculation test file to confirm unrelated journal behavior remains intact.
3. Manually verify sidebar navigation, `?view=ROADMAP` deep linking, dark/light themes, keyboard navigation, and mobile layout.

No new dependencies or test tooling are required.
