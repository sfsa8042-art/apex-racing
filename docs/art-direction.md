# APEX Racing — Phase IV art direction

Baseline: release candidate `e7e2909` (independent screenshot review: 81/100). Branch `claude/apex-racing-design-overhaul-3kyyma`.
Scope: visual quality, distinctiveness and perceived sophistication — no rebuild, no change to analytical code (`lib/telemetry/{analyzer,parser,delta,diagnostics,segments,heatmap,reference,trackpath}`, `lib/patterns`, `types/`, `app/api/` remain byte-identical to `2fd603a`).

Before/after screenshots: `docs/visual-review/phase4/` (index in its `README.md`). Pattern specifications: `docs/design-system.md` (sections marked *Phase IV*).

---

## 1. Creative direction

**Thesis: a precision instrument, edited like a motorsport magazine.** The product should feel expensive because of composition, measured type and exact data — not because of effects.

| Principle | What it means in practice |
|---|---|
| **One signal colour** | Lime marks the primary action, the current selection and the brand. It is not a data colour (sector hues changed accordingly). One documented exception: the apex annotations in the landing hero, where lime *labels* the brand's namesake. |
| **Photography is a plate, not a wallpaper** | Photographs are framed and cropped deliberately (hero plate, 2.25 : 1 catalog crops) and never sit under body text. Only the edges that meet text are darkened. |
| **Swiss grid, editorial rhythm** | Asymmetric splits (title left, intro right), sticky section titles, large mono numerals, ruled lists. Consecutive sections never share a layout. |
| **Rules, not boxes** | Group with 1 px rules and the 1 px-gap grid; never nest bordered cards. Removed box-in-box patterns from the analysis panels, Sessions and Profile. |
| **Numbers are the hero of the app** | Mono tabular figures, values before chrome; scores are calibrated numbers with a short bar — not coloured rings. |
| **Honesty is part of the look** | Synthetic/sample data is labelled; full-lap aggregation vs recorded samples is stated; comparisons state what was compared. |

## 2. Changes and their justification

Every change below was judged on rendered screenshots (Chromium, 1440 × 900 and 390 × 844, English and Russian).

### Landing (`82fb875`, `6eee76e`)

| Change | Visual / usability benefit |
|---|---|
| Hero photograph moved to a right-hand plate (60 % width on desktop; top band on phones), headline on clean black | Before, the headline sat across the car's bonnet and the whole photo was dimmed to keep it readable. Now neither competes: the car is shown at 92 % brightness, the type at full contrast. |
| Lighting: short left fade (28 % of the plate) + floor fade under the trace; no global darkening | Preserves the photograph's own light; legibility comes from composition rather than a dark veil. |
| APEX eyebrow (lime square · **APEX** · rule · descriptor) | Makes the brand name part of the first read without enlarging the logo. |
| **Apex annotations** on the sample-lap trace: each measured speed minimum gets a lime hairline, "APEX n" and its speed | A signature that is both brand and data: it teaches what an apex is, using real telemetry, in the brand's colour. Derived by prominence (≥ 12 km/h), not placed by hand. |
| Product plate regenerated from the current build (built-in sample lap, collapsed rail, 1600 × 1000) | The old plate showed the retired rainbow track map from Phase II. |
| Plate wider than the text column (max 1360 px) with four numbered pins and a four-column legend | Frames the product as an object and explains it in place instead of a generic checklist. |
| Fidelity copy corrected | "Every recorded sample represented — nothing smoothed" overstated the full-lap view. Now: dense laps are summarised per pixel column (first, lowest, highest, last); zooming shows every recorded sample; the chart's indicator says which. Onboarding no longer claims APEX shows "exactly" where time is lost. |
| Section rhythm: split header (01), wide plate (02), sticky title + editorial numerals (03), list-left / text-right (04), text / mock (05), ruled notes (06), asymmetric CTA | Breaks the repeated "heading → centred block" cadence. |
| Phones: a legible detail crop of the plate (map + charts) | The whole workspace at 358 px wide was unreadable. |

### Telemetry workspace (`dcbe988`, `87e3fd2`, `6eee76e`)

| Change | Benefit |
|---|---|
| **Collapsible sidebar** → 56 px icon rail (tooltips, remembered) | +168 px for the instrument (1216 → 1384 px at 1440). |
| **Adjustable analysis panel** (320–600 px; drag, keyboard, double-click reset) | Findings-heavy work gets a wider panel; chart-heavy work a wider chart. Evaluated alternatives: a draggable map/chart split (rejected — the map height now follows the viewport, 260–400 px, which covered the need without another control) and free-form panels (rejected — layout state without analytical benefit). |
| Track-map labels sized in CSS pixels (were 4–5 px), `T1`-style turn labels, clamped inside the frame | Corner labels are readable at any map size; the selected corner's delta badge no longer falls off the edge on phones. |
| Scores: number + 3 px bar instead of five coloured rings | Removes the most "gamified" element; the numbers now lead. |
| Sector deltas stacked under sector times; metric bar fits one row at 1440 and wraps (never scrolls) when narrower | Clearer numerical hierarchy; fixed a Phase IV regression found by axe (scrollable region). |
| Channel toggles merged into the chart toolbar as a borderless legend | One row instead of two bordered rows; the legend is the control. |
| Reference trace `#a1a1aa`, 1.5 px, `6 3` dash; axis labels 11 px | Reference visibly distinct from the user trace without competing with it; better axis legibility. |
| Analysis panels: ruled lists instead of nested boxes | Less fragmentation; the workspace reads as one instrument. |

### Dashboard (`ba521b7`)

Same-circuit **progression**: personal best, latest lap vs PB, change since the first lap, technique-score trend, and a lap-time chart (faster up, running best dashed, PB tagged). Only laps on the same recognised circuit — and the same car when the files name one — are compared; the qualification is printed under the chart. Without two comparable laps an explicit empty state says what is needed. No history is invented.

### Academy (`3bb9679`)

- **Learning roadmap**: all 11 modules in order, grouped by level, with completion rings; selects a module.
- **Lesson stepper**: numbered rail; theory = round marker, practice = square marker + outlined tag.
- **Diagrams fitted to their frames** (several used ~40 % of the available area) and given more height; emoji removed from diagram labels.
- **Apex diagram redrawn** as a plan view of a 90° corner: early apex (22° into the corner) runs out to the exit kerb; late apex (60°) exits on a straighter line. The previous drawing was a gentle S-bend where the two lines were barely distinguishable.

### Tracks and Cars (`edef884`)

Photograph-led detail (2.25 : 1 crop, credit directly beneath), display-weight titles, larger specification numerals, accent-rule selection instead of a full lime outline, sector hues without lime.

### Upload, Saved uploads, Profile (`aa7d0ee`)

- Upload: a lime **Choose a file** inside the drop zone (the primary action was previously an unlabelled zone plus an outline "sample" button) and a three-row example of the expected file with required columns highlighted.
- Saved uploads: unboxed empty state with a small flow (simulator folder → saved uploads → analysis); one primary action.
- Profile: the third repetition of "stored in this browser" replaced by what the profile is actually used for.

### Photography and attribution (`501005f`, `82fb875`)

| Photograph(s) | Licence | Visible credit before | After |
|---|---|---|---|
| Landing hero — Osajus Photography (Wikimedia Commons) | CC BY 2.0 | **None** (code comment only — release blocker B5) | Credit line under the hero copy: photographer → source, licence → deed, changes ("cropped, graded darker at the edges"); full entry on `/credits` |
| 4 car photographs | CC BY-SA 4.0 / CC BY 2.0 | Caption under the selected car | Unchanged, plus link to `/credits` |
| 21 circuit photographs | CC0, CC BY 2.0/3.0, CC BY-SA 2.0/3.0/4.0 | Caption under the selected photo only (other angles uncredited when not selected) | Unchanged, plus `/credits` listing every photograph |

`/credits` is generated from the same records the product renders, so it cannot drift from what is shown. Licence names, authors and sources were taken from `public/images/*/CREDITS.md` and `lib/catalog/*`; nothing was added that those files do not state. Modifications are described as made: crop, resize, WebP/JPEG encoding; for the hero also the on-page gradients and 92 % brightness.

### Mobile (`6eee76e`)

Inspected EN and RU at 390 × 844 on the landing, workspace (sample and comparison), Academy and Tracks. Fixed: clipped map badge, wrapping Russian toolbar (Reset becomes icon-only below 640 px), unreadable product plate. The Academy roadmap scrolls horizontally on phones by design (a partly visible next node signals it).

## 3. Visual acceptance — honest assessment

No numerical score is assigned in this phase. Assessment against the requested criteria, from the rendered screenshots:

| Criterion | Before (e7e2909) | After | Remaining weakness |
|---|---|---|---|
| Brand recognition | Lime + wordmark only; hero could be any dark SaaS | APEX eyebrow, apex annotations on real data, consistent lime-as-signal | No custom typeface or mark beyond the existing logo; the OG image still uses an older "AP" mark (not changed — outside scope) |
| Premium perception | Dimmed photo under text; boxed sections | Photograph as plate; editorial numerals; fewer boxes | Product plate is still a screenshot; no bespoke product renders |
| Composition | Repeating centred sections | Varied, asymmetric rhythm | The Desktop section (05) is still a conventional text/mock split |
| Typography | Good | Display titles on catalog detail; larger spec numerals; 11 px chart axes | Russian display headlines wrap to three lines on phones |
| Optical alignment | Good | Pins, rules and numerals aligned to the grid | Map labels can still overlap the start/finish marker on tight corners |
| Information hierarchy | Score rings competed with times | Times lead; scores are calibrated numbers | Metric bar wraps to two rows between 1024 and ~1400 px with the sidebar open |
| Interaction quality | Fixed layout | Rail, resizable panel, roadmap selection | Panel width is not resizable on touch-only tablets in landscape below 1024 px (stacked layout instead) |
| Data readability | 4–5 px map labels | 11–12 px labels; clearer reference | Official-outline maps still show no reference line (pre-existing) |
| Mobile quality | Plate unreadable, clipped badge | Fixed | The workspace remains long on phones |
| Attention to detail | Emoji in diagrams, uncredited hero photo | Removed; credited | — |

## 4. Validation (final build of this phase)

See `docs/release-readiness.md` §1 for commands and exact results: production build, typecheck, lint (0 errors, 5 pre-existing warnings), `test:i18n`, `test:charts`, upload lifecycle, Chromium journeys **43/43** (7 new Phase IV checks), axe **0 violations / 74 states**, responsive sweep **110 states, 0 overflow, 0 console errors**, desktop frontend build. Performance: see §5.

## 5. Performance

Interleaved runs of the `e7e2909` build and this phase's build, Chromium, 4× CPU, 10 Mbps / 40 ms, median of 5 — lab data, not field data.

| Case | Phase III (`e7e2909`) | Phase IV | Note |
|---|---|---|---|
| `/` LCP | 528 ms | 884 ms | **Attribution change, not slower delivery** — see below |
| `/telemetry` LCP | 428 ms | 432 ms | noise |
| Sample lap: longest task / slowest interaction | 115 / 72 ms | 128 / 72 ms | within run-to-run variation (Phase III measured 131 ms in its own session) |
| 9,000-row lap: longest task / slowest interaction | 173 / 56 ms | 148 / 80 ms | mixed, within variation |
| CLS (all cases) | 0 | 0 | |

**Landing LCP.** Chrome does not count an image that fills the viewport as an LCP candidate, so in Phase III the LCP element was the headline. The hero photograph is now a 60 % plate, so it is counted. A second instrumented run (5 × each build) shows the same file (`mercedes-1920.webp`, 274,960 bytes) arriving at ~755 ms in both builds, the headline painting at the same time (FCP 480–664 ms), and the photograph painting at 844–940 ms in Phase IV. What the visitor sees is unchanged; the metric now includes the photograph. If a lower LCP figure matters for search ranking, a 1600 px hero derivative (the plate needs ~1,600 px at 900 px height) would trim ~85 kB (≈ 70 ms at 10 Mbps). Left as an owner option: it changes the metric more than anything a visitor would notice.

## 6. Not done in this phase

- APEX Desktop UI — explicitly out of scope.
- Firefox / Safari, screen readers, real telemetry — still unverified (release-readiness B1, B2, B4).
- First-load JS grew by 4–5 kB on every route (the new EN/RU copy in the shared translation catalog) and by 7 kB on `/dashboard` (plus the progression chart). Shared chunks are unchanged (87.2 kB).
