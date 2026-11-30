# APEX Design Overhaul — Implementation Checklist

Branch: `claude/apex-racing-design-overhaul-3kyyma` · Baseline: `2fd603a`

Legend: `[x]` done and verified in the browser · `[~]` partially done (see notes) · `[ ]` not done

## Phase A — Foundation
- [x] Repository inspection (architecture, styling, i18n, charts, tests) — `docs/design-audit.md`
- [x] Baseline build, typecheck, tests recorded
- [x] Baseline screenshots: 7 viewports EN + 3 viewports RU × 10 routes/states (110 captures)
- [x] Design audit with P0–P3 priorities
- [x] Semantic tokens: colour, status, telemetry channels, spacing, radius, motion, focus (`app/globals.css`)
- [x] Tailwind wired to tokens; legacy `zinc-*`/`lime-*` aliased; tightened radius scale
- [x] Contrast: muted text to 6.0:1; text uses of zinc-600/700 promoted
- [x] Type scale: 11 px minimum; restrained tracking; `.apex-*` typographic classes; tabular mono
- [x] Primitives: `Button` (+ `buttonVariants`), `Badge`, `Card`, `StatCard`, `Brand`
- [x] App shell: grouped sidebar, header, language switch, skip link, `main` landmark
- [x] Design system documentation — `docs/design-system.md`

## Phase B — Core product
- [x] TelemetryChart: exact traces (no spline / stride decimation), physical units from `rawData`, reference hidden without a real reference, real-pixel rendering, keyboard scrubbing + live readout
- [x] DeltaChart: position + sign + CVD-safe colour encoding, labelled regions, max-loss marker
- [x] LiveTrackMap: honest labelling for unrecognised tracks, corrected legends, reduced glow, readable overlays
- [x] Cursor HUD overlaid (no layout shift)
- [x] Metrics bar hierarchy; measured vs derived labelling
- [x] Analysis tabs as ARIA tabs; diagnostics findings hierarchy (observation → evidence → meaning → practice)
- [x] Insight category derived from insight type (was always "Line")
- [x] Upload onboarding: requirements, sources, next steps, data-handling note
- [x] Upload states: idle, drag, processing (determinate), invalid columns, invalid JSON, too short, generic failure; desktop-session failure inline (was `alert()`)
- [x] Sample data clearly labelled (badge + banner)
- [x] Post-analysis summary as an accessible modal dialog
- [~] Chart zoom/brush selection — not implemented (no existing zoom to preserve; would be new functionality)
- [x] (Phase II) Chart fidelity corrected: raw-sample envelope; Phase I claim of "every sample drawn" was inaccurate

## Phase C — Ecosystem
- [x] Academy catalog: neutral module treatment, level meter, selection/next-step accent only, ARIA filter group
- [x] Academy: real driving streak (replaced hard-coded "3 days")
- [x] Academy `?module=` deep links from telemetry findings
- [x] Lesson view header refined
- [~] Lesson stage components (`LessonStage`, `ConceptDiagram`, `StageProgress`) inherit tokens but were not individually redesigned
- [x] Download page: product presentation, availability states, requirements, steps, compatibility table
- [x] Dashboard / Sessions: data values neutral, status colours semantic
- [x] Tracks / Cars / Profile: dedicated pass in Phase II
- [ ] Desktop (Tauri) app UI — audited at source level only; not changed (separate build, separate Tailwind config)

## Phase D — Public presentation
- [x] Hero: single headline hierarchy, factual spec strip, restrained photo treatment
- [x] Product showcase (sample-data demo) on tokens
- [x] Workspace section with a real product screenshot
- [x] Connected workflow
- [x] Academy section from real module data (server-side summary, no lesson text in bundle)
- [x] Desktop section, project background, final CTA
- [x] Multi-column footer
- [x] Reveal: content visible without JavaScript

## Phase E — Refinement
- [x] Responsive: 1920 → 375 px, no horizontal overflow on any captured route (EN/RU)
- [x] Localisation: all new copy in EN + RU catalogs (`ds.*`), parity test passing
- [x] Accessibility: axe WCAG 2.x A/AA violations 43 → 0 on audited states (Phase I: 8 states; Phase II: 52 states)
- [x] Motion tokens, no bounce, global reduced-motion contract
- [x] Performance measured before/after (no regression beyond noise)

## Phase F — Validation
- [x] `npm run test:i18n` · `scripts/test-upload-lifecycle.cjs`
- [x] `tsc --noEmit`
- [x] ESLint enabled (`next/core-web-vitals`): 0 errors, 5 pre-existing warnings
- [x] Production build
- [x] Browser functional checks (16/16)
- [x] Before/after screenshots — `docs/screenshots/`
- [x] Final report — `docs/design-overhaul-report.md`

---

# Phase II — Final design excellence

## Review
- [x] Independent critical review of Phase I in the rendered product, with real-size data (9k-row lap) — appended to `docs/design-audit.md`
- [x] Investigated the 300→600-point claim: interpolated resampling still dropped events → fixed and tested

## Product truthfulness
- [x] Raw-sample envelope for charts + `npm run test:charts`
- [x] Removed simulated driver rank from Dashboard
- [x] Same-track-only lap comparison on Dashboard
- [x] Landing copy corrected ("represented", not "drawn")

## Secondary pages
- [x] Shared `PageHeader` / `AppPage` / `SectionHeading`
- [x] Dashboard information architecture (latest analysis, recent laps, progress, next step)
- [x] Sessions (header actions, stats strip, segmented filters, skeletons, two-path empty state, dead button fixed)
- [x] Tracks / Cars (tokenised catalog module, shared header)
- [x] Profile (identity header, local-storage note, delete confirmation)
- [x] Onboarding overlay as an accessible dialog

## Landing
- [x] Hero signature from the real built-in sample lap
- [x] Numbered chapter system across sections
- [x] Full-width product showcase, refreshed screenshot
- [x] Hero copy visible on first paint (LCP)

## Workspace
- [x] Metric bar fits at 1440 px with a reference lap; ± for zero deltas
- [x] Sample note inline on wide screens
- [x] Empty-plan subtitle fixed

## Microinteractions
- [x] Animated tab indicator, pressed states, CSS tooltips (reduced-motion contract applies)

## Performance
- [x] Profiled before optimising (CPU profiles, stage timing)
- [x] Translation memo (i18n self time 114 → 44 ms on sample load)
- [x] Yield between analysis stages (longest task on a 9k-row lap 377 → 151 ms, baseline → Phase II)
- [x] Academy lesson catalog loaded only on `/academy` (−45 kB first-load JS on every other route); translation output verified identical for 13,460 strings
- [ ] Web Worker for analysis — evaluated, not justified by measurements (bootstrap + structured clone ≈ compute cost)

## Validation
- [x] Build, typecheck, lint (0 errors), unit tests (i18n, charts, upload lifecycle)
- [x] Browser journeys: 16 + 13 checks (Chromium)
- [x] axe: 0 violations across 52 states (9 routes + dialogs, EN/RU, desktop/mobile)
- [x] Interleaved performance measurement: baseline vs Phase I vs Phase II
- [x] Three-way screenshot comparison in `docs/screenshots/{baseline,phase1,phase2}`
- [ ] Firefox / WebKit — **not performed** (engines not installed; installing is not permitted in this environment) — harness and CI matrix added in Phase III
- [ ] Screen-reader testing — **not performed** — manual checklist added in Phase III

---

# Phase III — Final polish & release readiness

Baseline `c089635`; all 13 earlier commits verified intact before starting.

## Telemetry fidelity
- [x] Raw / interpolated / aggregated / analytical data separated (`lib/telemetry/display.ts`, design-system §8)
- [x] M4 aggregation at recorded distance and order; recorded samples when ≤ 2 per pixel
- [x] Cursor values interpolated by distance everywhere (chart, HUD, map, live regions)
- [x] `test:charts`: brake spikes, throttle changes, multiple extrema per column, ordering, zoomed fidelity, reference alignment, units, cursor source, unchanged analyser output

## Chart exploration
- [x] Drag-to-select zoom, Ctrl/⌘+wheel zoom, Shift+wheel pan, overview navigator, reset
- [x] Keyboard (+ − [ ] 0, arrows) and named toolbar buttons; touch selection with vertical scroll preserved
- [x] One view and cursor shared by all charts, HUD and map; km axis; visible-range text; data-source indicator

## Track map
- [x] Perceptual sequential speed scale (truncated cividis) with numeric legend; palette evaluation documented
- [x] Diverging time-vs-reference ribbon with numeric legend (where the map draws the reference)
- [x] Keyboard model (one tab stop), position text, live region; unknown tracks use detected corners
- [ ] Reference line / delta ribbon on official-outline tracks — not available (pre-existing; documented)

## Performance
- [x] Profiled with source maps (`APEX_SOURCEMAPS=1`, off by default) before changing code
- [x] Sample-lap longest task 259 → 131 ms (baseline 201); 9k-row lap 183 → 189 ms (baseline 454); interleaved, median of 5, 4× CPU — lab data, not field INP

## Polish
- [x] Academy reading experience; emoji removed from lesson controls; hero trace label
- [x] Sector ordering defect (in-place sort in `lib/coach/voice.ts`) fixed
- [x] Generic copy templates removed from the pattern translator

## Validation
- [x] Two consecutive clean production builds; typecheck; lint (0 errors, 5 pre-existing warnings)
- [x] `test:i18n`, `test:charts`, upload-lifecycle
- [x] Browser journeys in repo (`npm run test:e2e`): 36/36 on Chromium; Phase I/II scratch suites 16/16 and 13/13
- [x] axe: 0 violations across 60 states
- [x] Responsive sweep: 110 captures, 0 overflow, 0 console errors
- [x] Visual review package `docs/visual-review/` (70 screens/states + 11 phase comparisons, index)
- [x] Cross-browser harness + CI matrix (`docs/testing/cross-browser.md`), screen-reader checklist
- [ ] Firefox / WebKit runs — **not performed** here (engines unavailable)
- [ ] Screen-reader pass — **not performed** (software unavailable)

---

# Phase IV — Art direction & visual identity

Baseline `e7e2909`; all 22 earlier commits preserved. Details: `docs/art-direction.md`.

## Photography & attribution
- [x] Audit of all 26 licensed photographs against `public/images/*/CREDITS.md` and `lib/catalog/*`
- [x] Visible hero credit (photographer, source, licence, changes) — release blocker B5 resolved
- [x] `/credits` page generated from the rendered photo records; linked from footer and catalog captions

## Landing
- [x] Hero recomposed: photograph as right-hand plate, headline on clean black, edge-only lighting
- [x] Brand: APEX eyebrow; apex annotations on the real sample-lap trace
- [x] Product plate regenerated from the current build (no Phase II rainbow map), widened, annotated
- [x] Fidelity copy corrected (aggregated full-lap vs recorded samples); onboarding "exactly" removed
- [x] Varied section rhythm (split headers, editorial numerals, ruled notes, asymmetric CTA)

## Workspace
- [x] Collapsible sidebar rail
- [x] Adjustable analysis panel width (map/chart split evaluated — map height follows viewport instead)
- [x] Map labels in real pixels, T1 labels, clamped to frame
- [x] Scores as calibrated numbers; sector deltas stacked; metric bar fits or wraps (never scrolls)
- [x] Channel toggles merged into chart toolbar; reference trace and axis legibility
- [x] Nested boxes removed from analysis panels

## Secondary pages
- [x] Dashboard same-circuit progression (PB, change, score trend) with honest empty state
- [x] Academy roadmap, lesson stepper (theory vs practice), fitted diagrams, apex diagram redrawn
- [x] Tracks/Cars photograph-led detail, display titles, neutral sector hues
- [x] Upload primary action + expected-file example; Saved uploads and Profile de-duplicated

## Mobile
- [x] EN/RU inspection; clipped map badge, wrapping toolbar and unreadable plate fixed

## Validation
- [x] Build, typecheck, lint, i18n, chart fidelity, upload lifecycle
- [x] Chromium journeys 43/43 (7 new checks); axe 0 / 74 states; responsive 110 states clean
- [x] Before/after screenshots — `docs/visual-review/phase4/`
- [ ] Firefox / WebKit, screen readers, real telemetry — still not performed (environment)
- [ ] APEX Desktop — out of scope by instruction
