# Implementation Plan: Calm UI Refresh

## Overview

Implementation is in TypeScript on Next.js 15, React 19, and Tailwind CSS 3. Tasks follow the rollout order in the design: Nureen merges tokens and shell to `main` first, then Sofea, Jiah, and Ain apply them in their own lanes. No file under `src/data/` changes.

## Tasks

- [x] 1. Set up test tooling (Nureen, `main`)
  - Add `vitest`, `fast-check`, `@testing-library/react`, `@testing-library/jest-dom`, and `jsdom` as dev dependencies in `package.json`.
  - Add a `test` script (`vitest --run`) and a `vitest.config.ts` with the `@/` path alias and a jsdom environment.
  - _Requirements: 9.1_

- [x] 2. Add design tokens (Nureen, `main`)
  - Extend `tailwind.config.ts` with `borderRadius.card` (20px) and `borderRadius.pill`, `boxShadow.soft` (8% opacity), `transitionDuration.calm` (220ms), and a 16px `fontSize.body`.
  - Add `.fade-in`, the `prefers-reduced-motion` overrides, and the `:focus-visible` sage outline to `src/app/globals.css`.
  - Keep every colour inside the Palette.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 6.1, 6.3, 6.4, 8.3, 9.1_

- [x] 3. Implement pure logic
  - [x] 3.1 Create `src/lib/splash-gate.ts` with `shouldShowSplash` and `markSplashShown`
    - Use the key `kifayah:splash-shown` and return `false` if storage throws.
    - _Requirements: 2.5_
  - [ ]* 3.2 Write property test for splash gating
    - **Property 1: Splash appears at most once per session**
    - **Validates: Requirements 2.5**
  - [x] 3.3 Add `EssentialNode` to `src/types.ts` and create `src/lib/essentials.ts` with `deriveEssentials`
    - Return `min(n, 3)` nodes in source order, mark the first as primary, and take `durationLabel` from the first step's `timeLabel`, or an empty string when there are no steps.
    - _Requirements: 4.1, 4.2, 4.4_
  - [ ]* 3.4 Write property test for essentials derivation
    - **Property 2: Essentials nodes are a bounded, verified projection of the scenario data**
    - **Validates: Requirements 4.1, 4.2**

- [x] 4. Build the shell components (Nureen, `main`)
  - [x] 4.1 Create `src/components/shell/SplashScreen.tsx`
    - Show the wordmark, tagline, and Adab_Disclaimer on `parchment`. Auto-advance after 1500ms, dismiss on tap or key press, call `onDone` once, clear the timer on unmount, and skip animation under reduced motion. Play no sound.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6, 2.7, 2.8, 7.1_
  - [x] 4.2 Create `src/components/shell/BottomNav.tsx`
    - Floating, fully rounded bar with three items of at least 48px height, a tinted and semibold active item, `aria-current="page"`, and visible focus rings.
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 8.2, 8.3, 8.4_
  - [x] 4.3 Update `src/app/page.tsx` to use the splash gate, `SplashScreen`, `BottomNav`, the region Chip header, and the `.fade-in` tab wrapper
    - Keep the Adab_Disclaimer footer on every tab, and keep the bottom padding so the last content clears the nav.
    - _Requirements: 2.5, 3.5, 3.6, 3.7, 6.1, 7.1, 8.1, 8.5_
  - [ ]* 4.4 Write component tests for the shell
    - Cover splash timing with fake timers, tap-to-dismiss, the single `onDone` call, `aria-current` per tab, tab switching, and the region Chip.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.6, 2.7, 3.2, 3.4, 3.5, 3.7_

- [x] 5. Checkpoint: shell merged to `main`
  - Ensure `npm run typecheck`, `npm run lint`, and `npm run test` pass, and ask the user if questions arise. Teammates rebase onto `main` after this point.
  - _Requirements: 9.4_

- [x] 6. Add the Essentials card to Practise (Sofea, `feat/practise`)
  - [x] 6.1 Create `src/components/practise/EssentialsCard.tsx`
    - Render the Timeline with one primary and up to two secondary nodes, each a `button` of at least 48px height. Add loading skeleton, empty, and error states with a retry control of at least 44px. Show no scores, streaks, or points.
    - _Requirements: 4.1, 4.2, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 8.2_
  - [x] 6.2 Integrate `EssentialsCard` into `PractiseTab.tsx`
    - Build the nodes with `deriveEssentials`, and open the matching scenario when a node is tapped.
    - _Requirements: 4.3, 9.2_
  - [ ]* 6.3 Write component tests for the Essentials card
    - Cover node tap, the empty state, the error state with retry, the loading placeholder, and absence of forbidden words.
    - _Requirements: 4.3, 4.4, 4.5, 4.6, 4.7_

- [x] 7. Apply tokens in the other lanes
  - [x] 7.1 Restyle `src/components/quick-guide/**` with cards, Chips, 16px body text, and the `.fade-in` motion (Jiah, `feat/quick-guide`)
    - _Requirements: 1.6, 5.1, 5.2, 5.3, 5.4, 9.3_
  - [x] 7.2 Restyle `src/components/chat/**` with cards, Chips, 16px body text, and the `.fade-in` motion (Ain, `feat/tanya-agent`)
    - _Requirements: 1.6, 5.1, 5.2, 5.3, 5.4, 9.3_

- [ ] 8. Verify the refresh
  - [ ]* 8.1 Write property test for the disclaimer on every screen state
    - **Property 3: Every screen state shows the Adab disclaimer**
    - **Validates: Requirements 7.1**
  - [ ]* 8.2 Add `scripts/check-ui-rules.mjs` and an npm script `check:ui`
    - Scan `src/**` for hex colours outside the Palette, forbidden words (`game`, `points`, `streak`, `Game Over`), `<audio>` elements, and `bounce`, `shake`, or `confetti` keyframes. Check that `src/data/` has no diff.
    - _Requirements: 1.1, 1.4, 2.8, 4.7, 6.2, 6.4, 7.2, 7.3, 7.4, 9.1_
  - [ ]* 8.3 Run layout and accessibility checks at 320px and 375px
    - Check for horizontal scroll, 44px tap targets, focus rings, accessible names for icon-only controls, and a 4.5:1 contrast ratio for every Palette text pair.
    - _Requirements: 1.6, 3.3, 3.6, 5.4, 8.1, 8.2, 8.3, 8.4_

- [x] 9. Final checkpoint
  - Run `npm run typecheck`, `npm run lint`, `npm run test`, and `npm run validate:sources`, and ask the user if questions arise.
  - _Requirements: 9.5_

## Notes

- Tasks marked `*` are optional and can be skipped for a faster first version.
- Each task names the owner and branch from the lane rules. Do not edit files outside your lane without Nureen's approval.
- Property tests run at least 100 iterations and carry the tag `Feature: calm-ui-refresh, Property N`.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1", "2"] },
    { "id": 1, "tasks": ["3.1", "3.3", "4.1", "4.2"] },
    { "id": 2, "tasks": ["3.2", "3.4", "4.3"] },
    { "id": 3, "tasks": ["4.4", "5"] },
    { "id": 4, "tasks": ["6.1", "7.1", "7.2"] },
    { "id": 5, "tasks": ["6.2"] },
    { "id": 6, "tasks": ["6.3", "8.1", "8.2", "8.3"] },
    { "id": 7, "tasks": ["9"] }
  ]
}
```
