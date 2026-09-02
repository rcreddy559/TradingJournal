# Options Trading Roadmap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add the supplied Options Trading Skills and Roadmap as a dedicated, responsive React tab in the authenticated Trading Journal shell.

**Architecture:** Add `ROADMAP` to the existing `AppView` navigation union, sidebar, shortcut allowlist, and `JournalShell` renderer. Convert the supplied static HTML into a focused `OptionsTradingRoadmapPage` with local React subcomponents and a scoped stylesheet using the existing theme variables; keep the first version read-only but give sections stable boundaries for future progress persistence.

**Tech Stack:** React 18, TypeScript, Vite, existing CSS variables/theme provider, Vitest for the existing pure-test suite.

---

## File map

- Modify `src/shared/types/app.ts`: add the `ROADMAP` view literal.
- Modify `src/features/journal/components/Sidebar.tsx`: expose the dedicated Roadmap navigation item.
- Modify `src/App.tsx`: accept `ROADMAP` in deep links and render the new page.
- Create `src/features/journal/pages/OptionsTradingRoadmapPage.tsx`: render the roadmap page and focused section components.
- Create `src/features/journal/pages/options-trading-roadmap.css`: theme-aware, responsive styles for the converted content.
- Modify `src/features/journal/index.ts`: export the new page if feature barrel consumers need it.
- Retain `src/features/journal/components/roadmap/Options_Trading_Skills_and_Roadmap.html` as the source reference during conversion; do not load it at runtime.
- Create `tests/roadmap.test.ts`: test the extracted static roadmap model and stable section identifiers without requiring a browser renderer.

### Task 1: Add the navigation contract

**Files:**
- Modify: `src/shared/types/app.ts`
- Modify: `src/features/journal/components/Sidebar.tsx`
- Modify: `src/App.tsx`

- [ ] **Step 1: Write the failing navigation test**

Create `tests/roadmap.test.ts` with a pure contract assertion that documents the new view identifier:

```ts
import { describe, expect, it } from "vitest";
import { AppView } from "../src/shared/types/app";

describe("roadmap navigation", () => {
  it("supports the dedicated ROADMAP view", () => {
    const view: AppView = "ROADMAP";
    expect(view).toBe("ROADMAP");
  });
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run:

```bash
npm run test -- tests/roadmap.test.ts
```

Expected: TypeScript/Vitest reports that `"ROADMAP"` is not assignable to `AppView`.

- [ ] **Step 3: Add the view and wire navigation**

Append `"ROADMAP"` to the `AppView` union in `src/shared/types/app.ts`. Add `{ key: "ROADMAP", label: "Roadmap" }` to the sidebar `items` array. Add `"ROADMAP"` to `SHORTCUT_VIEWS` in `src/App.tsx`.

- [ ] **Step 4: Run the focused test**

Run:

```bash
npm run test -- tests/roadmap.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit the navigation contract**

```bash
git add src/shared/types/app.ts src/features/journal/components/Sidebar.tsx src/App.tsx tests/roadmap.test.ts
git commit -m "feat: add roadmap navigation tab"
```

### Task 2: Extract the roadmap page model and React components

**Files:**
- Create: `src/features/journal/pages/OptionsTradingRoadmapPage.tsx`
- Modify: `tests/roadmap.test.ts`

- [ ] **Step 1: Define a typed, stable section model in the test**

Extend `tests/roadmap.test.ts` with the expected page export and section IDs:

```ts
import { ROADMAP_SECTIONS } from "../src/features/journal/pages/OptionsTradingRoadmapPage";

it("exposes stable roadmap sections for future progress tracking", () => {
  expect(ROADMAP_SECTIONS.map((section) => section.id)).toEqual([
    "skills",
    "technical-knowledge",
    "risk-management",
    "professional-routine",
    "full-time-roadmap",
  ]);
  expect(ROADMAP_SECTIONS.every((section) => section.title.length > 0)).toBe(true);
});
```

- [ ] **Step 2: Run the focused test and verify it fails**

Run `npm run test -- tests/roadmap.test.ts`.

Expected: FAIL because the page module and `ROADMAP_SECTIONS` do not exist.

- [ ] **Step 3: Implement the page boundary and subcomponents**

Create `OptionsTradingRoadmapPage.tsx` with:

```tsx
export interface RoadmapSection {
  id: string;
  title: string;
  description: string;
}

export const ROADMAP_SECTIONS: RoadmapSection[] = [
  { id: "skills", title: "Skills You Must Master", description: "Technical knowledge, risk management, psychology, and discipline." },
  { id: "technical-knowledge", title: "Technical Knowledge", description: "Greeks, option-chain reading, price action, and market mechanics." },
  { id: "risk-management", title: "Risk Management & Psychology", description: "Position sizing, stop-loss discipline, emotional regulation, and journaling." },
  { id: "professional-routine", title: "Daily Routine", description: "The preparation, observation, execution, and review cycle of a professional trader." },
  { id: "full-time-roadmap", title: "Roadmap to Full-Time Trading", description: "A staged path from study and simulation to measured live execution." },
];
```

Implement focused components in the same file: `RoadmapHero`, `SectionHeading`, `SkillCard`, `Callout`, `RoadmapPhase`, and `RoadmapFooter`. Render semantic `<main>`-compatible `<section>` markup with `id` values from `ROADMAP_SECTIONS`, keeping meaningful content from the supplied HTML: hero statistics, the 30/70 technical-versus-psychology split, Greeks, option-chain reading, price action, SEBI/margin context, position sizing, stop-losses, emotions, journal routine, professional daily routine, staged roadmap, and risk disclaimer.

Use `<details>`/`<summary>` for long phase groups where appropriate, normal buttons only for actual actions, and safe external links with `target="_blank"` and `rel="noreferrer"` when links are retained. Do not use `dangerouslySetInnerHTML`, an iframe, or a runtime fetch of the HTML file. Keep the page read-only and avoid journal store changes.

- [ ] **Step 4: Run the focused test**

Run `npm run test -- tests/roadmap.test.ts`.

Expected: PASS, including the stable section ID assertion.

- [ ] **Step 5: Commit the page model and components**

```bash
git add src/features/journal/pages/OptionsTradingRoadmapPage.tsx tests/roadmap.test.ts
git commit -m "feat: convert options roadmap into React page"
```

### Task 3: Add theme-aware responsive roadmap styling

**Files:**
- Create: `src/features/journal/pages/options-trading-roadmap.css`
- Modify: `src/features/journal/pages/OptionsTradingRoadmapPage.tsx`

- [ ] **Step 1: Add the stylesheet import and required class structure**

Import `./options-trading-roadmap.css` from the page. Use a single `.roadmap-page` scope and classes for the hero, stats, section headers, skill grid, callouts, roadmap phases, tables, and footer. Avoid the source document’s global `body`, `:root`, font, reset, and navigation rules because the app shell owns those concerns.

- [ ] **Step 2: Implement the scoped styles**

Use existing variables such as `--panel`, `--panel-strong`, `--line`, `--text`, `--muted`, `--accent`, `--green`, `--red`, and `--warn`. Provide:

```css
.roadmap-page {
  max-width: 1180px;
  margin: 0 auto;
  padding: 2rem clamp(1rem, 3vw, 2.5rem) 4rem;
}

.roadmap-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}

@media (max-width: 760px) {
  .roadmap-grid {
    grid-template-columns: 1fr;
  }
}
```

Add visible `:focus-visible` treatment, readable table overflow on narrow screens, mobile-safe stat/card grids, and dark/light contrast without hard-coded page background colors. Do not depend on Google Fonts or external network assets.

- [ ] **Step 3: Run the focused test**

Run `npm run test -- tests/roadmap.test.ts`.

Expected: PASS; CSS import does not alter the pure model contract.

- [ ] **Step 4: Commit the styling**

```bash
git add src/features/journal/pages/OptionsTradingRoadmapPage.tsx src/features/journal/pages/options-trading-roadmap.css
git commit -m "style: match roadmap page to journal theme"
```

### Task 4: Render the page and expose the feature barrel

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/features/journal/index.ts`

- [ ] **Step 1: Add the page import and renderer**

Import `OptionsTradingRoadmapPage` in `src/App.tsx` and add:

```tsx
{ui.view === "ROADMAP" && <OptionsTradingRoadmapPage />}
```

Export it from `src/features/journal/index.ts` as:

```ts
export { default as OptionsTradingRoadmapPage } from "./pages/OptionsTradingRoadmapPage";
```

- [ ] **Step 2: Run the type/build validation**

Run:

```bash
npm run build
```

Expected: TypeScript compilation and Vite production build succeed.

- [ ] **Step 3: Run the existing tests**

Run:

```bash
npm run test
```

Expected: all existing tests and `tests/roadmap.test.ts` pass.

- [ ] **Step 4: Commit the shell integration**

```bash
git add src/App.tsx src/features/journal/index.ts
git commit -m "feat: render options roadmap tab"
```

### Task 5: Perform manual acceptance checks

**Files:**
- No source changes expected; adjust the page only if an acceptance issue is found.

- [ ] **Step 1: Start the app**

Run `npm run dev` and open the displayed local URL.

- [ ] **Step 2: Verify navigation and deep linking**

Confirm the sidebar contains `Roadmap`, clicking it renders the roadmap without changing trade data, and opening the app with `?view=ROADMAP` selects the page before the query is removed.

- [ ] **Step 3: Verify responsive and theme behavior**

Check dark and light theme toggles, keyboard focus and `<details>` controls, horizontal table overflow, readable cards at mobile width, and no horizontal page-level overflow.

- [ ] **Step 4: Verify source-content coverage**

Confirm the page includes the source document’s core sections and the footer risk disclaimer, while the old standalone HTML is not loaded or embedded.

- [ ] **Step 5: Commit any acceptance fixes**

```bash
git add src/features/journal/pages/OptionsTradingRoadmapPage.tsx src/features/journal/pages/options-trading-roadmap.css
git commit -m "fix: polish roadmap acceptance behavior"
```

