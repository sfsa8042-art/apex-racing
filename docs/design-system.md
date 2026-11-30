# APEX Design System

The visual language of APEX: a calm, precise, dark motorsport-engineering interface. Restraint does the work — consistent surfaces, disciplined accent use, tabular data and exact charts.

Source of truth:

| Layer | File |
|---|---|
| CSS tokens (colour, spacing, radius, motion, focus) | `app/globals.css` (`:root`) |
| Tailwind mapping of tokens | `tailwind.config.ts` |
| Shared typographic / component classes | `app/globals.css` (`@layer components`, `.apex-*`) |
| Chart colours for SVG | `lib/ui/chartTheme.ts` (mirrors `--ch-*`) |
| React primitives | `components/ui/{Button,Badge,Card,StatCard,Brand}.tsx` |
| Behaviour hooks | `lib/hooks/useDialog.ts`, `lib/hooks/useElementWidth.ts` |
| Page structure (app) | `components/layout/PageHeader.tsx` (`PageHeader`, `AppPage`, `SectionHeading`) |
| Landing language | `components/landing/Chapter.tsx`, `components/landing/HeroTrace.tsx` |
| Chart display data | `lib/telemetry/display.ts` (raw-sample envelopes; display only) |

---

## 1. Colour

All colours are RGB triplets so Tailwind opacity modifiers work: `bg-lime-400/10`, `border-line/50`.

### Neutral ramp (graphite)

| Token | Value | Role | Contrast on bg |
|---|---|---|---|
| `--n-950` | `9 9 11` | Application background | — |
| `--n-900` | `17 17 20` | Primary surface | — |
| `--surface-2` | `24 24 28` | Secondary / hover surface | — |
| `--surface-3` | `31 31 36` | Elevated / selected surface | — |
| `--n-800` | `36 36 41` | Subtle border, interactive surface | — |
| `--n-700` | `52 52 59` | Strong border | — |
| `--n-600` | `92 92 102` | Non-text UI (icons, strong strokes) | 3.0:1 |
| `--n-500` | `140 140 150` | **Muted text** | 6.0:1 (AA) |
| `--n-400` | `169 169 178` | Secondary text | 8.5:1 |
| `--n-100` | `240 240 242` | Primary text | 17:1 |

Legacy `zinc-*` utilities are **aliased** to this ramp in `tailwind.config.ts`, so existing markup inherits the tuned values. New code should prefer the semantic names:

| Semantic utility | Token |
|---|---|
| `bg-canvas` | `--bg` |
| `bg-surface` / `bg-surface-2` / `bg-surface-3` | surfaces |
| `bg-surface-interactive` | `--surface-interactive` |
| `text-fg` / `text-fg-secondary` / `text-fg-muted` / `text-fg-disabled` | text |
| `text-fg-on-accent` | text on lime |
| `border-line-subtle` / `border-line` / `border-line-strong` | borders |

Rule: never use `zinc-600`/`zinc-700` for text. They are for borders and non-text marks only.

### Accent (APEX lime)

| Token | Value | Use |
|---|---|---|
| `--accent-400` | `#a3e635` | Brand, primary action, active navigation, selection, focus ring |
| `--accent-300` | `#bef264` | Hover |
| `--accent-500` | `#84cc16` | Pressed |

Lime is a **signal**, not decoration. It appears on at most: the primary CTA of a view, the active nav item's rail/icon, the selected item, "try on your next lap" practice blocks, and the brand mark. It is **not** used for data values, lap times, generic borders, or "good" scores.

### Status

Distinct from the brand accent so "success" never reads as "click me".

| Token | Value | Meaning |
|---|---|---|
| `--success` | emerald `#34d399` | Completed, good score, strength |
| `--warning` | amber `#fbbf24` | Medium priority, attention |
| `--danger` | red `#f87171` | Error, high priority, time lost |
| `--info` | sky `#7dd3fc` | Sample/demo data, neutral notices |

Status is always paired with an icon and/or text — never colour alone.

### Telemetry channels

| Channel | Token | Colour | Rationale |
|---|---|---|---|
| Speed | `--ch-speed` | `#e4e4e7` | Neutral white primary trace (engineering-tool convention); keeps lime free for UI |
| Throttle | `--ch-throttle` | `#4ade80` | Motorsport convention |
| Brake | `--ch-brake` | `#f87171` | Motorsport convention |
| Gear | `--ch-gear` | `#c084fc` | |
| Steering | `--ch-steer` | `#fbbf24` | |
| Delta | `--ch-delta` | `#60a5fa` | |
| Time lost | `--ch-loss` | `#f87171` | Always with `+` sign, plotted above zero |
| Time gained | `--ch-gain` | `#2dd4bf` (teal) | Luminance/hue-separable from red for red-green CVD; `−` sign, below zero |
| Reference lap | `--ch-ref` | `#8c8c96` dashed | Comparison encoding is line style + neutral grey, never a second hue of the same channel |

`lib/ui/chartTheme.ts` holds the same values for SVG (presentation attributes cannot resolve CSS variables reliably).

---

## 2. Typography

Families (via `next/font`, all with Latin + Cyrillic):

- **Manrope** — display (`font-display`): page/section titles, hero.
- **IBM Plex Sans** — body (`font-sans`).
- **IBM Plex Mono** — data (`font-mono`): values, units, file names, technical labels. Always `tabular-nums slashed-zero` (set globally on `.font-mono`).

| Role | Class | Size / weight |
|---|---|---|
| Display (hero) | `.apex-display` | clamp(40–72 px) / 700, −0.045em |
| Page title | `.apex-page-title` | clamp(28–40 px) / 650 |
| Section heading | `.apex-section-title` | clamp(26–36 px) / 650 |
| Subsection | `.apex-subsection-title` | 18 px / 600 |
| Eyebrow | `.apex-eyebrow` | 12 px / 600, caps, 0.08em, accent |
| Intro / lead | `.apex-intro` | 16 px / 1.65, secondary |
| Body | `text-sm`–`text-base` | 14–16 px |
| Supporting | `text-[13px]` / `text-xs` | 13 / 12 px |
| Technical label | `.apex-label` | 11 px mono caps, 0.06em, muted |
| Data value | `.apex-value` (+ `.apex-unit`) | mono 600 tabular; unit at 0.72em muted |
| Minimum | `text-2xs` | **11 px** — nothing smaller in HTML; SVG axis text ≥ 10 px |

Uppercase is reserved for `.apex-label`/`.apex-eyebrow` metadata. Headings and buttons are sentence case. `text-wrap: balance` on headings.

---

## 3. Spacing & layout

4 px grid: `--space-1…24` = 4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 96 px (Tailwind's default scale matches).

| Context | Value |
|---|---|
| Page gutter | `--page-pad` 24 px (16 px < 640 px) |
| Content width | `--content-max` 1152 px via `.apex-container` |
| Landing section rhythm | `py-20 sm:py-28` |
| Panel padding | 16–20 px (`p-4`/`p-5`) |
| Dense panel rows | `px-4 py-3` |
| Control gaps | 8 px; groups 12–16 px |

Workspace rule: analysis views favour chart area over padding — panels are separated by 1 px lines, not gaps and cards.

---

## 4. Shape & elevation

Radius scale (overrides Tailwind): `sm 3` · `DEFAULT 4` · `md 6` · `lg 8` · `xl 10` · `2xl 12` · `3xl 14` px.

| Element | Radius |
|---|---|
| Badges, kbd, small tags | 4 px |
| Chips, segmented items, small buttons | 6 px |
| Buttons, inputs | 8 px |
| Panels, cards | 10 px |
| Showcase frames, dialogs | 12–14 px |

Borders: 1 px `line` (default) or `line-strong` (raised/hover). Elevation: `shadow-raised` (subtle, for floating showcase panels) and `shadow-overlay` (dialogs, menus, HUD). No glows.

Focus: 2 px lime outline, 2 px offset (`:focus-visible` globally; `focus-visible:ring-2 ring-lime-400 ring-offset-2` on primitives).

---

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-fast` / `duration-fast` | 120 ms | Hover, press, colour changes |
| `--dur-base` / `duration-base` | 160 ms (Tailwind default) | Toggles, tabs |
| `--dur-slow` / `duration-slow` | 240 ms | Dialog/menu enter, panels |
| `--ease-standard` | `cubic-bezier(0.2,0,0,1)` | Default |
| `--ease-emphasized` | `cubic-bezier(0.22,1,0.36,1)` | Entrances |

No overshoot/bounce springs, no perpetual decorative animation (pulses removed from status dots), no scroll hijacking. Landing reveals are one-shot, below the fold only, and content is visible without JavaScript. Hero copy is never animated from opacity 0 (it must be the first-paint LCP element). Buttons and chips press by 1 px (`active:translate-y-px`). `prefers-reduced-motion: reduce` collapses all animation and transition durations globally.

---

## 6. Components

### Button (`components/ui/Button.tsx`)

`variant`: `primary` (lime, one per view) · `secondary` (raised neutral) · `outline` · `ghost` · `danger`.
`size`: `sm` 32 px · `md` 40 px · `lg` 48 px.
Links that look like buttons use `buttonVariants({ variant, size })` — never `<Link><button>`.

### Badge

Small 4 px-radius label, sentence case. `default · accent · success · warning · danger · info · muted`. Use `info` for sample/demo data markers.

### Panel / card

`.apex-panel` or `rounded-xl border border-line bg-surface-1`. Hover: `border-line-strong bg-surface-2`. Selected: `border-lime-400/40 bg-surface-2`.

### Segmented control & tabs

- `.apex-segmented` with `aria-pressed` buttons — view switches and filters.
- `.apex-tab` with `role="tab"` / `aria-selected` — panel tabs; 2 px accent underline that grows in (`scaleX`, 240 ms emphasized); arrow-key navigation.
- `.apex-chip` with `aria-pressed` — channel toggles, corner selectors.

### Dialog

`useDialog(open, onClose)` + `role="dialog" aria-modal="true" aria-labelledby`. Provides initial focus (`data-autofocus`), Tab trap, Escape, scroll lock and focus return.

### Application page structure

Every application page uses `AppPage` (max 1152 px, or 1440 px `wide` for catalogs) and `PageHeader`:

- **Section label** — mono `.apex-label` naming where the page lives (Analyse / Learn / Reference). Lime caps eyebrows are reserved for public pages.
- **Title** — `.apex-page-title`; **description** — one sentence on purpose and data scope.
- **Actions** — right-aligned; at most one primary.
- Content starts 32 px below the header rule. Grouped metrics use the 1 px-gap grid (`gap-px bg-zinc-800/80` with cells on `bg-surface-*`) instead of separate cards.

### Landing chapters

Sections open with `Chapter` — a lime two-digit index, a 32 px rule and a mono caps label ("01 — Platform"). It is the landing page's engineering-document voice; don't use it inside the app.

The hero signature (`HeroTrace`) draws the built-in sample lap's real speed, throttle and brake channels, parsed on the server and labelled "Built-in sample lap". Never replace it with invented data.

### Tooltip

`data-tip="…"` on icon-only or abbreviated controls (always together with `aria-label`). CSS-only, 300 ms show delay, appears on hover and keyboard focus; `data-tip-side="left"` near the right edge.

### Navigation

Sidebar groups: **Analyse** (Telemetry, Dashboard, Sessions) · **Learn** (Academy, Profile) · **Reference** (Tracks, Cars) · Download. Active item: `surface` fill, lime icon, 2 px lime rail. Mobile: disclosure menu with the same groups.

### Brand

`<Brand />` / `<BrandMark />` — the single logo implementation (lime tile with an apex chevron).

---

## 7. Data presentation

- Values in mono tabular figures; units smaller and muted (`.apex-unit`).
- Lap times `m:ss.mmm`; deltas always signed (`+0.312 s`, `−0.120 s`, `±0.000`) and, where space allows, with a trend arrow.
- Sectors and corner deltas: 3 and 2 decimals respectively (unchanged from the analyser).
- Label what kind of number it is: **measured** (lap time, max speed, brake zones), **derived** (scores, delta, potential gain), **interpretation** (findings).
- Findings follow: observation → evidence → what it means → try on your next lap → related Academy module.

## 8. Charts

- **Every recorded sample is represented.** Laps are aligned on a 600-point distance grid (for cursor and reference alignment), and each grid point carries the min and max of all raw samples in its distance bin (`lib/telemetry/display.ts`). The trace is drawn through those extremes in recorded order; when points outnumber pixels, columns merge bins by min-of-min / max-of-max. No spline smoothing, no stride decimation, no overshoot. Guarded by `npm run test:charts`.
- Interpolated grid values are still what the cursor readout shows (value *at* that distance); the envelope only affects the drawn line.
- Axes in physical units from the analyser's `rawData` (never re-scale normalised data with a guessed constant).
- SVG `viewBox` tracks the rendered width (`useElementWidth`) so text is real CSS pixels on any screen.
- Grid lines `#1f1f24`, axis text `#8c8c96` at 10 px mono, alternating lane fills.
- Reference: neutral grey dashed; hidden when there is no real reference (diagnostic mode).
- Cursor: neutral white line, per-lane value badge with reference value, position pill on the x-axis; keyboard scrubbing (←/→, Shift for ×5, Home/End, Esc) with an `aria-live` readout.
- Synchronised overlays (cursor HUD) are overlaid, never inserted, so scrubbing never shifts layout.
- Lap time leads the metric bar; the reference time sits beneath it in muted mono, and the signed gap follows. Zero deltas are written `±0.000` in neutral ink.
- Track map: speed colour scale labelled "slow → fast"; unrecognised tracks show "Unknown track · schematic outline", never a real circuit name.

## 9. Localisation

Academy lesson copy is a separate catalog loaded only by the Academy route (`shared/i18n/academy.ts`); see `docs/localisation.md`.


All new copy lives in `messages/catalog/{sources,en,ru}.json` under `ds.*` keys and renders via `useCopy()`. Russian strings run 10–35 % longer — prefer layouts that wrap (no fixed widths on text), count-first labels (`Уроков: 4`) to avoid inflection, and avoid truncating values.
