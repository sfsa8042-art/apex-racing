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

### Track-map scales (Phase III)

| Scale | Type | Colours | Semantics |
|---|---|---|---|
| **Speed** | Sequential, perceptually ordered | Upper range (0.44–1.0) of **cividis**: `#707173 → #8a8779 → #a69d75 → #c4b56c → #e4cf5b → #fee838` | Slow = dim grey, fast = bright yellow. Normalised to the lap's own min–max; the legend prints both in km/h. |
| **Time vs reference** | Diverging, centred on zero | `#2dd4bf` (gain) → `#52525b` (0) → `#f87171` (loss), opacity grows with magnitude | Same encoding as the delta chart. Legend prints ±max in seconds. |

Palette evaluation (luminance on the asphalt colour `#17171f`): the previous rainbow ramp had **non-monotonic luminance** (faster could look darker) and 2.1:1 minimum contrast; full-range viridis, magma and cividis start near-black (1.1–1.2:1); viridis ends in yellow-green next to the brand lime; magma passes through red/pink (brake/loss semantics). Truncated cividis keeps **monotonic luminance, ≥ 3.6:1 everywhere, no red/green**, and was designed for colour-vision deficiency. Colours on the line are quantised to 32 steps for rendering; the legend values are exact. Corner markers are neutral; selection uses the accent. Speed is never conveyed by colour alone: the keyboard position text and the charts give the value in km/h.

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

Phase IV rule: **don't nest bordered boxes.** Inside a panel, group with 1 px rules (`divide-y`, `border-t`) or the 1 px-gap grid; a list of steps is a ruled, numbered list, not a stack of cards.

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

**Apex annotations (Phase IV).** Each local speed minimum of the trace with ≥ 12 km/h prominence is marked by a lime hairline and a mono "APEX n" label, with the measured speed beside the dip. This is the one place lime touches a trace — as an annotation layer naming the brand after what it marks, not as a data colour. It is limited to the landing hero.

**Hero composition (Phase IV).** The photograph is a plate on the right 60 % of the hero (full width, top 58 vh, on phones). Only the edges that meet text are faded — a 28 % left fade into the copy column and a floor fade under the trace; the car itself is shown at 92 % brightness. The headline never sits over the car.

**Section rhythm (Phase IV).** Sections deliberately vary: split headers (title left, intro right), a product plate wider than the text column with numbered pins, a sticky title with an editorial numeral list, ruled (unboxed) notes, and an asymmetric closing call to action. Don't repeat one layout twice in a row.

### Track map interaction

One tab stop (`role="group"` with instructions). ← / → move along the lap (Shift ×10), Home / End, ↑ / ↓ jump to the previous / next corner, Enter opens the corner in the analysis panel, Esc clears. The position text (distance, % of lap, speed, throttle, brake, corner) is shown in the legend panel and announced through a live region — the text alternative to colour. Unrecognised tracks use corners detected in the lap, never another circuit's names.

### Tooltip

`data-tip="…"` on icon-only or abbreviated controls (always together with `aria-label`). CSS-only, 300 ms show delay, appears on hover and keyboard focus; `data-tip-side="left"` near the right edge.

### Navigation

Sidebar groups: **Analyse** (Telemetry, Dashboard, Sessions) · **Learn** (Academy, Profile) · **Reference** (Tracks, Cars) · Download. Active item: `surface` fill, lime icon, 2 px lime rail. Mobile: disclosure menu with the same groups.

**Collapsible rail (Phase IV).** The desktop sidebar collapses to a 56 px icon rail with a toggle at its foot (`aria-pressed`, "Collapse/Expand sidebar"). In the rail every link keeps an `aria-label` and a right-side tooltip (`data-tip-side="right"`); group labels become 20 px hairlines. The state is a per-viewer preference (`localStorage: apex_sidebar_collapsed`) and gives the workspace ~170 px.

### Panel splitter (Phase IV)

`.apex-splitter` — a 1 px rule with an 11 px invisible grab area, `role="separator" aria-orientation="vertical"` with `aria-valuemin/max/now`. Drag, ← / → (Shift ×4), Home / End; double-click resets. Used between the workspace visuals and the analysis panel (320–600 px, default 400, remembered per viewer). Hidden in the stacked (< 1024 px) layout.

### Channel toggles (Phase IV)

`.apex-channel` — borderless legend-as-control: a 12 px stroke in the channel colour, the name, `aria-pressed`. Off = 35 % stroke and strikethrough. They sit at the start of the chart toolbar (`TelemetryChart toolbarStart`), so legend, toggles, zoom controls and the data-source indicator are one row.

### Scores (Phase IV)

A score is a calibrated number, not a gauge: `71/100` in mono with a 3 px bar beneath (status hue — success ≥ 85, warning ≥ 70, danger below — on the bar only, never on the number). Sub-scores use the same cell at `text-sm` with normal-case labels. No rings.

### Metric bar

Groups (lap/gap · sectors · scores · measured stats · potential) separated by 1 px rules. Sector deltas sit beneath the sector time. The bar fits one row at 1440 px with the sidebar expanded; narrower desktops **wrap** to a second row — never a horizontal scroll that hides metrics.

### Editorial photograph plate (Phase IV)

On Tracks and Cars the selected item opens on its photograph, cropped 2.25 : 1 (16 : 9 on phones), with the credit bar directly beneath, then the display-weight title (`clamp(30px, 3.4vw, 48px)`) and specification numerals (26 px mono). The selected list item is marked by a 3 px accent rule, not a full lime outline.

### Photo credits

Every licensed photograph has a visible credit: photographer (linked to the source), licence (linked) and the changes made. The landing hero carries a one-line credit under the copy column; catalog photos carry it in their caption bar; `/credits` lists all of them from the same records the product renders (`lib/catalog/{heroPhoto,carPhotos,trackPhotos}.ts`). Never remove a credit or describe a change that was not made.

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

### Data provenance (Phase III)

| Kind | Where | Shown as |
|---|---|---|
| **Raw recorded telemetry** | parsed rows, each at its recorded lap distance | the trace, whenever the view holds ≤ 2 samples per pixel column ("Recorded samples") |
| **Display aggregation** | `visibleSeries()` M4: first, min, max, last of each pixel column, in recorded order at recorded distance | the trace when samples outnumber pixels ("Aggregated" + explanation) — no value or position is invented |
| **Interpolated telemetry** | `valueAt()`: linear between the two neighbouring samples | cursor readouts (chart, HUD, track map, live region), labelled as interpolated |
| **Analytical data** | analyser outputs (cumulative time delta on its published grid, findings, scores) | drawn as published, never re-smoothed |

Laps are aligned by fraction of their own lap distance — the analyser's convention for the time delta. Y scales are fixed from the whole lap so they do not jump while zooming.

### Exploration

- One **view** (visible lap-fraction window) and one **cursor** are shared by the main chart, per-channel charts, delta chart, cursor HUD and track map.
- **Pointer:** drag across the chart to zoom into that range (≥ 8 px); click/move sets the cursor. **Ctrl/⌘ + wheel** zooms at the pointer, **Shift + wheel** (or horizontal wheel) pans; a plain wheel always scrolls the page. Touch: horizontal drag selects, vertical scrolling is preserved (`touch-action: pan-y`).
- **Keyboard (chart focused):** ← / → cursor (Shift ×5), Home / End, + / − zoom at the cursor, [ / ] pan half a view, 0 full lap, Esc clears the cursor.
- **Toolbar:** zoom out, zoom in, pan left/right (named buttons with tooltips), the visible range in km and % of lap, "Show full lap", and the data-source indicator.
- **Overview strip** (when zoomed): full-lap speed with the visible window; drag the window or click to centre it. Not a tab stop — the toolbar and keys cover it.
- **Track map:** dims the lap outside the visible range.

- Traces follow the provenance table above. Every recorded sample's value appears in the full-lap trace (as an extreme, first or last of its pixel column), and every sample is drawn individually once the view is narrow enough. The exact sequence *between* the four kept samples of a dense column is not drawn — zoom in to see it. Guarded by `npm run test:charts` (spikes, throttle changes, multiple extrema per column, ordering, zoomed fidelity, reference alignment, units, cursor interpolation, unchanged analyser output).
- Axes in physical units from the analyser's `rawData` (never re-scale normalised data with a guessed constant).
- SVG `viewBox` tracks the rendered width (`useElementWidth`) so text is real CSS pixels on any screen.
- Grid lines `#1f1f24`, axis text `#8c8c96` at 11 px mono (10 px before Phase IV), alternating lane fills.
- Reference: neutral grey `#a1a1aa` (7.6 : 1), 1.5 px, `6 3` dash — lighter and longer-dashed than before so it reads against the user trace, still darker than the speed trace; hidden when there is no real reference (diagnostic mode).
- Track-map labels are sized in **CSS pixels**, not viewBox units: the map measures its box and converts (`upx`), so corner labels are 11–12 px at any map size (they were 4–5 px). Corners read `T1`, `T2` (`П1` in Russian) with the full name as a `<title>`; labels are clamped inside the frame.
- Cursor: neutral white line, per-lane value badge with reference value, position pill on the x-axis; keyboard scrubbing (←/→, Shift for ×5, Home/End, Esc) with an `aria-live` readout.
- Synchronised overlays (cursor HUD) are overlaid, never inserted, so scrubbing never shifts layout.
- Lap time leads the metric bar; the reference time sits beneath it in muted mono, and the signed gap follows. Zero deltas are written `±0.000` in neutral ink.
- Track map: speed colour scale labelled "slow → fast"; unrecognised tracks show "Unknown track · schematic outline", never a real circuit name.

### Dashboard progression (Phase IV)

Lap-time progression is drawn only for **comparable** laps: the same recognised circuit (from the file name) and the same car when the files name one; the qualification is printed under the chart. Faster is **up** (inverted lap-time axis, labelled "faster ↑"); the running best is a dashed grey step line; the personal best is a filled point with a "PB m:ss.mmm" tag. Technique score shares the x axis below (0–100). Without two comparable laps, an empty state explains exactly what is needed.

### Academy diagrams (Phase IV)

`ConceptDiagram` fits each diagram's drawn content to its frame (`getBBox` + 5 % padding) and frames are 192–240 px tall. Labels are plain text — no emoji. Correct technique: lime solid; mistake: red dashed; annotations in mono with leader lines. Lessons are a numbered stepper: theory = round marker, practice = square marker with an outlined tag.

## 9. Localisation

Academy lesson copy is a separate catalog loaded only by the Academy route (`shared/i18n/academy.ts`); see `docs/localisation.md`.


All new copy lives in `messages/catalog/{sources,en,ru}.json` under `ds.*` keys and renders via `useCopy()`. Russian strings run 10–35 % longer — prefer layouts that wrap (no fixed widths on text), count-first labels (`Уроков: 4`) to avoid inflection, and avoid truncating values.
