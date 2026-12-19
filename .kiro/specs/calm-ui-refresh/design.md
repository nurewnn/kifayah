# Design Document

## Overview

This design restyles Kifayah with structural ideas from Headspace (splash, essentials timeline, floating bottom nav, soft cards and chips, gentle fades) while keeping the existing muted Palette. It changes presentation only. No file in `src/data/*.json` is touched.

Key decisions:

- **Tokens first.** Colours, radius, shadow, and motion values live in `tailwind.config.ts` and `src/app/globals.css`. All other work consumes them. This lets Nureen merge tokens to `main` before other lanes restyle (Requirement 9.4).
- **No new dependencies for UI.** Tailwind CSS 3 and `lucide-react` already cover cards, chips, icons, and fades. Motion uses CSS transitions, not an animation library.
- **Splash lives in the shell.** A `SplashScreen` component in `src/components/shell/` is rendered by `page.tsx`. It sits outside every teammate's lane folder, so it needs no cross-lane edits.
- **Essentials derivation is a pure function.** `deriveEssentials(scenarios)` takes the verified scenario list and returns up to three nodes. The Practise tab (Sofea's lane) renders the result. The function lives in `src/lib/essentials.ts`, so it is testable and shared.
- **Headspace colours are rejected.** Saturated blue, orange, and yellow backgrounds, illustrated faces, and sound are excluded (Requirements 1.4, 1.5, 2.8, 6.2).
- **Minimum text size.** Existing code uses `text-sm` (14px) and `text-xs` (12px) in places. Requirement 1.6 sets body text at 16px, so the token `text-body` is defined as 16px and lane owners replace `text-sm` on body copy. Chips and the footer disclaimer may stay smaller only if they are labels, not body text. Footer disclaimer text uses 14px at minimum.

## Architecture

```mermaid
flowchart TD
  Layout[layout.tsx fonts and body] --> Page[page.tsx App_Shell]
  Tokens[tailwind.config.ts and globals.css Design_Tokens] --> Page
  Page --> Gate{Splash gate: sessionStorage flag}
  Gate -->|not shown| Splash[SplashScreen]
  Gate -->|shown| Shell[Header + Tab area + Footer + Bottom_Nav]
  Splash -->|1500ms or tap| Shell
  Shell --> Practise[PractiseTab - Sofea]
  Shell --> Quick[QuickGuideTab - Jiah]
  Shell --> Tanya[TanyaTab - Ain]
  Practise --> Essentials[EssentialsCard]
  Essentials --> Derive[deriveEssentials]
  Derive --> Data[(scenarios.selangor.json)]
```

### Rollout order

1. Nureen merges tokens, `SplashScreen`, `BottomNav`, header, and shell changes to `main`.
2. Sofea, Jiah, and Ain rebase and restyle their lanes using the tokens.
3. Sofea adds `EssentialsCard` to `PractiseTab`.

## Components and Interfaces

### Design tokens (`tailwind.config.ts`, `globals.css`)

| Token | Value | Use |
| --- | --- | --- |
| `borderRadius.card` | `20px` | Cards |
| `borderRadius.pill` | `9999px` | Chips, Bottom_Nav, nav items |
| `boxShadow.soft` | `0 4px 16px rgba(26,36,33,0.08)` | Raised surfaces, 8% opacity |
| `transitionDuration.calm` | `220ms` | Tab fade, nav tint |
| `fontSize.body` | `16px / 1.6` | Body text |
| `colors.*` | Existing Palette plus tints | All colours |

`globals.css` adds:

- `.fade-in`: opacity 0 to 1 over `calm` duration with ease-out.
- `@media (prefers-reduced-motion: reduce)`: sets `animation: none` and `transition: none` on `.fade-in`, `.splash`, and nav items.
- `:focus-visible` outline: 2px `sage` with 2px offset.

### `SplashScreen` (`src/components/shell/SplashScreen.tsx`)

```ts
interface SplashScreenProps {
  onDone: () => void;
  durationMs?: number; // default 1500
}
```

- Renders a full-viewport `parchment` surface with the wordmark (`font-serif`, `sage`), the tagline, and the Adab_Disclaimer.
- Calls `onDone` after `durationMs` through `setTimeout`, and immediately on tap or key press.
- Clears the timer on unmount.
- Uses `role="dialog"` with `aria-label="Kifayah"`, and a visually hidden "Tap to continue" hint.

### Splash gate (`src/lib/splash-gate.ts`)

```ts
const KEY = 'kifayah:splash-shown';
export function shouldShowSplash(storage: Pick<Storage, 'getItem'>): boolean;
export function markSplashShown(storage: Pick<Storage, 'setItem'>): void;
```

`shouldShowSplash` returns `true` only when `storage.getItem(KEY)` is `null`. If `sessionStorage` is unavailable or throws, the gate returns `false`, so a storage failure never traps the user behind a splash.

### `BottomNav` (`src/components/shell/BottomNav.tsx`)

```ts
interface BottomNavProps {
  tabs: { id: TabId; label: string; icon: LucideIcon }[];
  active: TabId;
  onSelect: (id: TabId) => void;
}
```

- Container: `fixed`, `bottom-3`, `mx-3`, `rounded-pill`, `bg-linen/95`, `shadow-soft`, `max-w-xl`.
- Item: `min-h-[48px]`, `rounded-pill`, icon above label. The active item has a `sage-soft` tint, `sage` text, and `font-semibold`. It carries `aria-current="page"`.
- The scrollable area keeps `pb-28` so the last content stays above the bar.

### Header (in `page.tsx`)

- `Kifayah` wordmark plus tagline on the left.
- A region Chip (`Selangor · JAIS`) on the right with `rounded-pill`.
- No decorative illustration.

### `EssentialsCard` (`src/components/practise/EssentialsCard.tsx`, Sofea)

```ts
interface EssentialNode {
  scenarioId: CaseCategory;
  title: string;
  durationLabel: string;
  source: string;
  sourceRef: string;
  primary: boolean;
}

export function deriveEssentials(scenarios: Scenario[]): EssentialNode[];

interface EssentialsCardProps {
  status: 'loading' | 'ready' | 'error';
  nodes: EssentialNode[];
  onOpen: (id: CaseCategory) => void;
  onRetry: () => void;
}
```

- `deriveEssentials` returns `min(scenarios.length, 3)` nodes in source order. The first has `primary: true`. `durationLabel` comes from `Scenario.steps[0].timeLabel`. A scenario with no steps yields an empty `durationLabel`.
- Primary node: larger `brass-soft` card with title and duration Chip. Secondary nodes: `linen` rows with a hollow circle on the Timeline line. The line uses `stoneLine`.
- Each node is a `button` with a 48px minimum height.
- Loading: skeleton rows of equal height. Empty: calm text plus the Adab_Disclaimer. Error: message plus a retry button of at least 44px.
- No numbers framed as achievements are rendered.

### Disclaimer placement

The Adab_Disclaimer renders in the shared footer inside `page.tsx`, which wraps every tab and its loading, empty, and error states, and also on the `SplashScreen`. Lane components must not remove or cover it.

## Data Models

No changes to `src/data/*.json` or `src/types.ts` apart from an optional addition:

```ts
export interface EssentialNode {
  scenarioId: CaseCategory;
  title: string;
  durationLabel: string;
  source: string;
  sourceRef: string;
  primary: boolean;
}
```

Session state is one `sessionStorage` key, `kifayah:splash-shown`, with value `"1"`. It holds no personal data.

## Error Handling

| Situation | Behaviour |
| --- | --- |
| `sessionStorage` unavailable or throws | Skip the splash and show the shell |
| Splash timer cleared by tap | `onDone` runs once only; a guard prevents a double call |
| Scenario data empty | Essentials empty state, disclaimer still visible |
| Scenario data fails to load | Essentials error state with retry |
| Scenario has no steps | Node shows its title with no duration Chip |
| Reduced motion enabled | Splash and fades skip animation |

## Testing Strategy

- **Property-based tests** with `fast-check` run on `vitest`, at least 100 iterations each, for the pure logic: splash gating, essentials derivation, and disclaimer presence. Add `vitest`, `fast-check`, and `@testing-library/react` as dev dependencies. This `package.json` change belongs to Nureen.
- **Component example tests** (React Testing Library) for splash timing with fake timers, tap-to-dismiss, Bottom_Nav `aria-current`, node tap, and loading, empty, and error states.
- **Smoke checks** (script): scan `src/**` for hex colours outside the Palette, forbidden words (`game`, `points`, `streak`, `Game Over`), `<audio>` elements, and `bounce`, `shake`, or `confetti` keyframes. Run `npm run validate:sources` and confirm `git diff` shows no change under `src/data/`.
- **Integration and accessibility checks**: browser tests at 320px and 375px for horizontal scroll, tap-target size of 44px, focus ring, accessible names with axe, and contrast of every text and background pair in the Palette against 4.5:1.
- **Manual review**: visual check that no bright colours, characters, or imagery of a deceased person appear, and that the app is usable on a real phone.

Criteria by test type:

| Test type | Requirements |
| --- | --- |
| Property | 2.5, 4.1, 4.2, 7.1 |
| Component example | 2.1 to 2.4, 2.6, 2.7, 3.2 to 3.5, 3.7, 4.3 to 4.6, 6.3 |
| Smoke scan | 1.1, 1.3, 1.4, 2.8, 4.7, 6.1, 6.2, 6.4, 7.2, 7.3, 8.5, 9.1, 9.5 |
| Integration and accessibility | 1.6, 3.3, 3.6, 5.4, 7.4, 8.1 to 8.4 |
| Manual review | 1.2, 1.5, 3.1, 5.1 to 5.3, 7.5, 9.2 to 9.4 |

## Correctness Properties

*A property is a characteristic that holds across all valid executions of the system. Properties connect requirements to automated checks.*

### Property 1: Splash appears at most once per session

*For any* sequence of app loads within one browser session, the splash is shown on the first load only. After `markSplashShown` runs, `shouldShowSplash` returns `false` for every later check using the same storage.

**Validates: Requirements 2.5**

### Property 2: Essentials nodes are a bounded, verified projection of the scenario data

*For any* list of scenarios, `deriveEssentials` returns exactly `min(n, 3)` nodes in source order. Exactly the first node is primary when the list is non-empty. Every node's `scenarioId`, `title`, `source`, and `sourceRef` equal the values of one scenario in the input, and no node exists without a matching scenario. An empty input yields an empty result.

**Validates: Requirements 4.1, 4.2**

### Property 3: Every screen state shows the Adab disclaimer

*For any* combination of screen (splash or one of the three tabs) and state (loading, empty, error, or ready), the rendered output contains the exact Adab_Disclaimer text.

**Validates: Requirements 7.1**

## Property Test Plan

| Property | Library | Generators | Iterations |
| --- | --- | --- | --- |
| 1 | `fast-check` with `vitest` | Random arrays of mount events and an in-memory storage fake | 100 or more |
| 2 | `fast-check` with `vitest` | Arrays of `Scenario` with random titles, step counts (including 0), and non-empty source strings | 100 or more |
| 3 | `fast-check` with `vitest` and React Testing Library | Tuples of screen and state drawn from the enumerated sets | 100 or more |

Each test carries the tag `Feature: calm-ui-refresh, Property N: <title>`.
