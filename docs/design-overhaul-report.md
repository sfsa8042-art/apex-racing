# APEX Racing — Design Overhaul Report

Branch `claude/apex-racing-design-overhaul-3kyyma` · baseline `2fd603a` · not deployed.

Companion documents: [`design-audit.md`](design-audit.md) (findings and priorities) · [`design-system.md`](design-system.md) (tokens, components, rules) · [`design-overhaul-plan.md`](design-overhaul-plan.md) (checklist) · [`screenshots/`](screenshots/) (before/after).

---

## 1. Summary

APEX already had a solid technical core and a recognisable black/lime identity. Its interface problems were systemic rather than cosmetic: no token layer (hundreds of hard-coded colours), lime used for everything, sub-AA text contrast, 7–9 px labels, and — most importantly for a telemetry product — charts that could misrepresent data. The overhaul establishes one token source, restores accent discipline, makes the charts exact, rebuilds the analysis workspace and upload experience, and re-composes the public pages around authentic product material.

Analytical code (`lib/telemetry`, `lib/patterns`, parsers, types, API routes) is byte-identical to baseline. The only change in the data path is the chart display resolution (`buildChartChannels(…, 600)` instead of the default 300 resampled points).

## 2. Correctness issues found and fixed

These were discovered during the audit/implementation and are more than visual:

| Issue | Impact | Fix |
|---|---|---|
| Speed lane re-scaled normalised data by a fixed 300 | Axis and cursor readout showed wrong km/h (e.g. 300 for a 270 km/h lap) | Chart reads physical `rawData` supplied by the analyser |
| Δ lane plotted normalised 0–1 values as seconds | Delta axis/readout meaningless | Same — physical seconds from `rawData` |
| Traces decimated to every 3rd point + Catmull-Rom spline | Short brake spikes could vanish; splines overshoot 0–100 % | Exact polylines; per-pixel min/max only when samples exceed pixels |
| Diagnostic mode drew the user's own lap as "reference" | Implied a comparison that did not exist | Reference trace hidden when no real reference |
| Unrecognised track rendered with Monza's official outline and labelled "MONZA 5.79 km" | Mislabelled every unknown-track lap, including the built-in sample | Official outlines only for recognised tracks; "Unknown track · schematic outline" label |
| Track-map legend read "slow → braking"; reference line labelled "Optimal" | Legend did not match the encoding (speed / max speed); "optimal" overstated a reference lap | "Speed: slow → fast", "Reference" |
| Every insight labelled "Line" | Segment insights have no `category`; lookup always fell back | Category derived from insight `type` |
| Academy streak hard-coded to 3 days | Fabricated statistic shown to every visitor | Real driving streak from local lap history |
| Cursor HUD inserted above charts on hover | Layout shift moved the chart under the pointer | HUD overlaid inside the chart column |
| Landing sections `opacity:0` until observed | Invisible without JS / slow hydration / print | Visible by default; only below-fold blocks animate |

## 3. What changed, by area

### Foundation
- **Tokens** (`app/globals.css`): neutral graphite ramp, brand accent, semantic surfaces/text/lines, status colours distinct from the brand, telemetry channel colours, 4 px spacing scale, radius, motion and focus tokens. Tailwind (`tailwind.config.ts`) resolves every colour to a token; legacy `zinc-*`/`lime-*` utilities are aliases, so ~500 existing class usages adopted the system without rewrites.
- **Contrast**: muted text 4.1:1 → 6.0:1; 78 text usages of zinc-600/700 (2.6:1 / 1.8:1) promoted.
- **Type**: 11 px floor (43 instances of 7–9 px removed), restrained tracking, `.apex-display/page-title/section-title/subsection-title/eyebrow/intro/label/value/unit`, global tabular mono.
- **Shape/motion**: radius scale tightened (cards 12–24 px → 10 px), overshoot springs and 10 s Ken Burns removed, global reduced-motion contract.
- **Primitives**: `Button` with `buttonVariants` for links, `Badge` (sentence case), `Card`, `StatCard`, single `Brand` mark (replaced four ad-hoc "AP" tiles), `useDialog`, `useElementWidth`, `lib/ui/chartTheme.ts`.

### App shell
Grouped sidebar (Analyse / Learn / Reference), uniform items with an accent rail for the active page (the glowing "Telemetry" pill is gone), quiet header with lap status, segmented language switch, profile link without nested `<button>`, skip link, focusable `main`.

### Telemetry workspace
Toolbar (breadcrumb, file, sample badge, Reset, New lap) · grouped metric bar with consistent label/value styles, neutral lap time, signed delta with arrow, measured vs derived labelling · status-tinted score arcs with neutral numbers · channel chips · exact telemetry chart with keyboard scrubbing and `aria-live` readout · delta chart with CVD-safe encoding · ARIA tabs (arrow keys) · findings as observation → evidence → what it means → try on your next lap → Academy deep link · overlaid cursor HUD · sample-data banner.

### Upload & onboarding
Two-column screen: drop zone (keyboard-operable button, drag-depth tracking), clearly labelled sample action, latest desktop uploads with inline failure state; requirements panel (required/optional channels, minimum samples, alias matching), where to find files per simulator, and what happens next — including an accurate note that recognised-track laps may be contributed to the community reference pool. Errors map to specific guidance (missing channel / invalid JSON / too short / generic) with "Choose another file". Processing state is a determinate step list in a `role="status"` region.

### Post-analysis summary
Now a real modal dialog: `role="dialog"`, `aria-modal`, labelled title, initial focus on the primary action, Tab trap, Escape and backdrop close, scroll lock, focus return. Values neutral; issue priority shown by an edge marker, not tinted boxes; emoji replaced with an icon.

### Academy
Neutral module cards with a three-step level meter; accent only for the selected module and the next lesson; ARIA filter group; lesson list as an ordered list; real streak; `?module=` deep links.

### Download
Product presentation with what-it-does list, release card with distinct states (loading / no build / fetch failure / available), system requirements, timeline-style setup steps, compatibility table, web-workspace fallback. Fixed: redirect-based errors are now distinguished, and the unconsumed redirect body is cancelled.

### Landing
Hero with one headline hierarchy and a factual spec strip (simulators, formats, languages, access) · product showcase (existing sample-data demo, restyled, channel colours aligned with the workspace) · workspace section using a real screenshot of the product with the built-in sample · connected three-step workflow · Academy section built from the real module list (server component passes only a summary) · Desktop section · project background (no external validation claimed) · final CTA · four-column footer.

## 4. Validation

| Check | Result |
|---|---|
| `npm run test:i18n` | Pass — 2,114 catalog entries (1,962 baseline + 152 new `ds.*`), all 29 lessons |
| `scripts/test-upload-lifecycle.cjs` | Pass |
| `tsc --noEmit` | Pass |
| ESLint | Previously unconfigured (interactive prompt). Added `.eslintrc.json` (`next/core-web-vitals`): **0 errors**, 5 warnings — all in pre-existing files (`LiveTrackMap`, `TrackHeatmap`, `TrackRenderer`) |
| `next build` | Pass |
| Browser functional checks (Playwright, production build) | **16/16 pass**: missing-channel and invalid-JSON errors are specific; valid CSV upload opens the dialog; initial focus, Tab trap, Escape; user laps not flagged as sample; keyboard chart scrub announces values in physical units; speed axis in km/h; ARIA tab arrow keys; Academy deep link; mobile nav open/Escape; skip link first; language switch; no page errors |
| Screenshot sweep | 10 routes/states × 7 viewports (EN) + 3 viewports (RU): no horizontal overflow, no console errors (see §7 for the sweep caveat) |

### Accessibility (axe-core 4.10, WCAG 2.0/2.1/2.2 A+AA rules, 1440×900, EN)

| State | Before | After |
|---|---:|---:|
| `/` | 0 | 0 |
| `/telemetry` (upload) | 5 | 0 |
| `/telemetry` (summary dialog open) | 14 | 0 |
| `/telemetry` (analysis) | 6 | 0 |
| `/academy` | 6 | 0 |
| `/dashboard` | 7 | 0 |
| `/sessions` | 5 | 0 |
| `/download` | 0 | 0 |
| **Total** | **43** | **0** |

Before-violations were colour contrast, unnamed profile button/link, small target, and an unnamed progress bar. Automated checks cover a subset of WCAG; manual keyboard checks are listed above. Screen-reader testing with a real AT was not performed.

### Performance (production build, Chromium, 4× CPU throttle, 10 Mbps / 40 ms, median of 3 per run)

| Route | LCP before | LCP after (two runs) | CLS before → after |
|---|---|---|---|
| `/` | 516 ms | 540 / 628 ms | 0 → 0 |
| `/telemetry` | 416 ms | 432 / 480 ms | 0.001 → 0 |
| `/academy` | 472 ms | 464 / 520 ms | 0.001 → 0 |

LCP stays far below the 2.5 s target; run-to-run variance on this shared machine (~±15 %) is larger than the before/after difference, so no regression or improvement is claimed. CLS is 0 everywhere after the cursor-HUD fix.

Sample-lap interaction (click → next paint, Event Timing, 4× throttle): 344 ms before; 360 ms and 120 ms in the two after runs. This is dominated by the synchronous parse/analysis path (unchanged, out of scope) and **cannot be said to meet the 200 ms INP target reliably**. Local lab numbers are not field data.

First-load JS: routes grew 7–16 kB (e.g. `/telemetry` 292 → 308 kB, `/` 234 → 246 kB). Most of the shared growth is the 152 new bilingual catalog entries, because the existing i18n design statically imports all catalogs into every route. The landing page avoids shipping Academy lesson text by summarising modules on the server. The product screenshot is lazy-loaded WebP (36–75 kB).

## 5. Screenshots

`docs/screenshots/before/` and `docs/screenshots/after/` contain 22 matched pairs (JPEG, 960 px / 390 px wide, long pages cropped at 4200 px) for Home, Telemetry upload, Telemetry analysis (sample), Academy, Download and Dashboard at 1440×900 and 390×844 in English, and the same minus Dashboard in Russian. File names match across folders. The full raw sets (220 PNGs) were produced locally by the capture harness and are not committed.

## 6. Scorecard (self-assessed, evidence-based)

| Category | Max | Score | Evidence / remaining weakness |
|---|---:|---:|---|
| Visual quality & brand | 15 | 13 | Consistent dark system, accent discipline, real product imagery. Hero still relies on a third-party photo; Tracks/Cars/Profile not re-composed. |
| Design-system consistency | 15 | 13 | One token source, aliased utilities, documented primitives. Many components still use inline utility markup rather than primitives; desktop app not aligned. |
| Typography & hierarchy | 10 | 9 | 11 px floor, defined scale, tabular data. Some lesson-stage components keep legacy caps/mono styles. |
| User experience | 15 | 13 | Upload onboarding, specific errors, findings hierarchy, deep links, honest labels. No chart zoom/brush; mobile workspace still long. |
| Telemetry & data viz | 15 | 14 | Exact traces, physical units, CVD-safe delta, keyboard scrubbing. Track-map speed scale is still a rainbow ramp. |
| Responsive | 10 | 9 | No overflow 1920–375 px, EN/RU. Mobile metric bar collapses but remains dense. |
| Accessibility | 10 | 9 | axe 43 → 0, dialog/tabs/skip link/keyboard chart. No real screen-reader pass; SVG track map not keyboard-operable. |
| Motion & interaction | 5 | 5 | Token-driven, no bounce, reduced-motion contract, no layout shift on scrub. |
| Performance | 5 | 3 | LCP/CLS flat and well under targets; JS +7–16 kB; sample interaction > 200 ms under 4× throttle (pre-existing). |
| **Total** | **100** | **88** | Below the 95 target — see §7. |

## 7. Limitations and not verified

- **Not reaching 95/100.** The largest gaps are structural, not cosmetic: per-route catalog size, the synchronous analysis interaction, and pages that inherit the system but were not re-composed (Tracks, Cars, Profile, lesson stages).
- **Desktop (Tauri) app** audited at source level only; its UI was not changed or built here (requires Rust/Tauri; separate Tailwind config). `shared/i18n` `LanguageSwitch` styling changed and uses only classes valid in both configs; `npm run build` in `desktop/` was not run.
- **Hover/active states** reviewed in source and spot-checked; not exhaustively screenshotted. Real devices, Safari and Firefox were not tested (Chromium only).
- **GitHub releases** are unreachable from this sandbox, so the Download page was verified only in its "no release / fetch failed" states. The available-download state was reviewed in code.
- **Screenshot sweep caveat:** one intermediate sweep ran against a stale server process and produced false 400 errors; it was discarded and re-run against a clean server. The `/download` route also exposed a real regression in that sweep (unconsumed redirect body), which was fixed before the final run.
- **Fonts**: Manrope / IBM Plex Sans / IBM Plex Mono retained (already good Cyrillic coverage); not replaced.
- `lib/academy/content.ts.bak` remains in the repository (out of scope).

## 8. Recommended next steps

1. Split message catalogs per route (or lazy-load the legacy source map) to recover ~10–40 kB per route.
2. Move telemetry parsing/analysis to a Web Worker to bring the sample/upload interaction under 200 ms.
3. Add chart zoom/brush with synchronised track-map highlighting.
4. Replace the rainbow speed scale with a perceptually uniform sequential ramp (needs a decision, since users may know the current colours).
5. Re-compose Tracks, Cars and Profile with the same primitives; align the Tauri UI with the token file.
6. Add Playwright visual-regression tests from the capture harness used here.
