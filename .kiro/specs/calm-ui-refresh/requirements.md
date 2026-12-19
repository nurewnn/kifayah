# Requirements Document

## Introduction

This feature refreshes the look and feel of Kifayah, taking structural cues from the Headspace iOS app: a quiet splash screen, rounded cards, a vertical "essentials" timeline, soft pill chips, a floating rounded bottom navigation bar, and gentle motion. Headspace's saturated blue, orange, and yellow palette and its illustrated characters are not adopted. Kifayah keeps its muted parchment, linen, sage, brass, terracotta, and ink palette so the app stays respectful for an Islamic funeral preparedness context.

The refresh changes presentation only. It adds no religious content, no new rulings, and no game mechanics.

## Glossary

- **Kifayah_App**: The Next.js phone-first web application for Islamic funeral preparedness.
- **App_Shell**: The shared layout in `src/app/page.tsx` containing the header, active tab area, footer, and bottom navigation.
- **Splash_Screen**: The brief full-screen introduction shown when the Kifayah_App first loads in a browser session.
- **Bottom_Nav**: The floating rounded navigation bar that switches between the Practise, Quick Guide, and Tanya Kifayah tabs.
- **Essentials_Card**: A card on the Practise tab that lists the learner's next suggested steps as a vertical timeline.
- **Timeline**: A vertical sequence of nodes connected by a line, used inside the Essentials_Card.
- **Design_Tokens**: The shared colour, radius, spacing, shadow, and motion values defined in `tailwind.config.ts` and `src/app/globals.css`.
- **Palette**: The approved colours `parchment` (#F6F3EC), `linen` (#FFFDF9), `sage` (#1E4D3B), `brass` (#A6783C), `terracotta` (#9E5035), and `ink` (#1A2421), plus tints and shades derived from them.
- **Adab_Disclaimer**: The text `Mazhab Syafi'i (Malaysia) · Rujuk pegawai agama untuk kes khas.`
- **Verified_Data**: Entries in `src/data/*.json`, each with non-empty `source`, `sourceRef`, and `reviewedBy` fields.
- **Reduced_Motion_Preference**: The user's operating system setting `prefers-reduced-motion: reduce`.
- **Chip**: A small rounded pill used for labels such as region or duration.

## Requirements

### Requirement 1: Respectful Palette and Design Tokens

**User Story:** As a young Malaysian Muslim learner, I want the app to feel calm and respectful, so that I can learn funeral procedures without distraction.

#### Acceptance Criteria

1. THE Design_Tokens SHALL define every colour used by the Kifayah_App from the Palette.
2. THE Design_Tokens SHALL define a shared corner radius of at least 16px for cards and a fully rounded radius for Chips and the Bottom_Nav.
3. THE Design_Tokens SHALL define one soft shadow value for raised surfaces that has no more than 12% opacity.
4. THE Kifayah_App SHALL NOT use saturated blue, bright orange, or bright yellow fills as backgrounds for any screen.
5. THE Kifayah_App SHALL NOT render cartoon characters, mascots, or illustrated faces.
6. THE Kifayah_App SHALL render body text at a minimum of 16px.

### Requirement 2: Splash Screen

**User Story:** As a learner, I want a quiet opening screen, so that the app feels calm from the first moment.

#### Acceptance Criteria

1. WHEN the Kifayah_App loads for the first time in a browser session, THE Splash_Screen SHALL display the Kifayah wordmark and tagline on a `parchment` background.
2. THE Splash_Screen SHALL display the Adab_Disclaimer.
3. WHEN the Splash_Screen has been visible for 1500 milliseconds, THE Kifayah_App SHALL transition to the App_Shell.
4. WHEN the user taps anywhere on the Splash_Screen, THE Kifayah_App SHALL transition to the App_Shell immediately.
5. WHEN the Kifayah_App has shown the Splash_Screen once in a browser session, THE Kifayah_App SHALL NOT show the Splash_Screen again in that session.
6. THE Splash_Screen SHALL NOT require login or any user input other than an optional tap.
7. WHILE the Reduced_Motion_Preference is active, THE Splash_Screen SHALL transition to the App_Shell without animation.
8. THE Splash_Screen SHALL NOT play any sound.

### Requirement 3: Header and Floating Bottom Navigation

**User Story:** As a learner on my phone, I want clear, reachable navigation, so that I can move between Practise, Quick Guide, and Tanya Kifayah with one thumb.

#### Acceptance Criteria

1. THE Bottom_Nav SHALL float above the page bottom with horizontal margin and fully rounded corners.
2. THE Bottom_Nav SHALL provide one item each for Practise, Quick Guide, and Tanya Kifayah.
3. THE Bottom_Nav SHALL render each item with a tap target of at least 44px by 44px.
4. WHILE a tab is active, THE Bottom_Nav SHALL mark that item as active using both a filled tint and a text weight change, and SHALL set `aria-current="page"` on it.
5. WHEN the user taps a Bottom_Nav item, THE App_Shell SHALL display the corresponding tab content.
6. THE App_Shell SHALL keep the last item of tab content fully visible above the Bottom_Nav.
7. THE App_Shell SHALL display the Kifayah wordmark and a region Chip in the header.

### Requirement 4: Essentials Card on the Practise Tab

**User Story:** As a learner, I want to see my next suggested steps at a glance, so that I know what to practise next.

#### Acceptance Criteria

1. THE Essentials_Card SHALL present a Timeline with one highlighted primary node and up to two secondary nodes.
2. THE Essentials_Card SHALL derive every node title and duration from Verified_Data.
3. WHEN the user taps a node, THE Kifayah_App SHALL open the scenario that node represents.
4. IF Verified_Data contains no scenarios, THEN THE Essentials_Card SHALL display an empty state with calm text and no node.
5. IF Verified_Data fails to load, THEN THE Essentials_Card SHALL display an error state with a retry control of at least 44px tap target.
6. WHILE Verified_Data is loading, THE Essentials_Card SHALL display a loading placeholder with the same dimensions as the loaded card.
7. THE Essentials_Card SHALL NOT display points, streaks, scores, levels, or progress counts framed as achievements.

### Requirement 5: Cards, Chips, and Typography

**User Story:** As a learner, I want content grouped into consistent rounded cards, so that screens are easy to scan.

#### Acceptance Criteria

1. THE Kifayah_App SHALL render grouped content on `linen` cards with the shared card radius and soft shadow from the Design_Tokens.
2. THE Kifayah_App SHALL render labels such as region, duration, and source in Chips.
3. THE Kifayah_App SHALL use the serif typeface for screen titles and a sans-serif typeface for body text.
4. THE Kifayah_App SHALL maintain a text contrast ratio of at least 4.5:1 against its background for all body text.

### Requirement 6: Gentle Motion

**User Story:** As a learner, I want soft transitions, so that the app feels peaceful and not lively.

#### Acceptance Criteria

1. WHEN the user switches tab, THE App_Shell SHALL fade the new tab content in over a duration between 150 and 300 milliseconds.
2. THE Kifayah_App SHALL NOT play any sound effect.
3. WHILE the Reduced_Motion_Preference is active, THE Kifayah_App SHALL disable fade, slide, and scale transitions.
4. THE Kifayah_App SHALL NOT use bouncing, shaking, confetti, or flashing animations.

### Requirement 7: Adab and Content Integrity

**User Story:** As a user and a reviewer, I want the redesign to keep every religious safeguard, so that appearance changes never alter verified content.

#### Acceptance Criteria

1. THE Kifayah_App SHALL display the Adab_Disclaimer on every screen, including the Splash_Screen, the three tabs, and every loading, empty, and error state.
2. THE Kifayah_App SHALL NOT refer to itself as a game in any user-facing text.
3. THE Kifayah_App SHALL NOT display lives, points, or Game Over screens.
4. THE Kifayah_App SHALL NOT add or alter any scenario step, kit fact, Quick Guide step, or knowledge chunk as part of this feature.
5. THE Kifayah_App SHALL NOT render imagery of a deceased person.

### Requirement 8: Phone-First Layout and Accessibility

**User Story:** As a learner on a small phone, I want everything to fit and be easy to tap, so that I can use the app anywhere.

#### Acceptance Criteria

1. THE Kifayah_App SHALL render with no horizontal scroll at viewport widths from 320px to 375px.
2. THE Kifayah_App SHALL render every interactive control with a tap target of at least 44px by 44px.
3. THE Kifayah_App SHALL show a visible focus ring on every interactive control when focused by keyboard.
4. THE Kifayah_App SHALL expose an accessible name for every icon-only control.
5. THE Kifayah_App SHALL NOT require login to access any screen.

### Requirement 9: Lane Ownership and Rollout

**User Story:** As a teammate, I want the refresh to respect folder ownership, so that our branches do not collide.

#### Acceptance Criteria

1. THE Design_Tokens, App_Shell, Splash_Screen, and Bottom_Nav SHALL be implemented only in files owned by Nureen: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`, `src/types.ts`, and `tailwind.config.ts`.
2. WHERE a change to `src/components/practise/**` is needed for the Essentials_Card, THE change SHALL be made by Sofea on the `feat/practise` branch.
3. WHERE restyling is needed in `src/components/quick-guide/**` or `src/components/chat/**`, THE change SHALL be made by Jiah on `feat/quick-guide` or Ain on `feat/tanya-agent` respectively.
4. THE Design_Tokens SHALL be merged to `main` before any teammate applies them in their own lane.
5. THE Kifayah_App SHALL pass `scripts/validate-sources.mjs` after the refresh.
