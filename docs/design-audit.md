# APEX Racing — Design Audit

Audit date: 2026-11-29 · Branch: `claude/apex-racing-design-overhaul-3kyyma` · Baseline commit: `2fd603a`

Method: full repository read of the web app (`app/`, `components/`, `features/`, `lib/`, `shared/`, `context/`), the desktop companion (`desktop/`), and the build/test scripts; production build served locally and inspected with Playwright (Chromium) at 1920×1080, 1440×900, 1280×800, 1024×768, 768×1024, 390×844, 375×812 (English) plus 1440×900, 1024×768, 390×844 (Russian) for ten routes/states (110 screenshots). Console errors and horizontal overflow were checked programmatically on every capture. Hover, focus and keyboard states were reviewed from source and spot-checked in the browser; they were not exhaustively screenshotted.

---

## 1. Architecture snapshot

| Area | Finding |
|---|---|
| Framework | Next.js 14.2 App Router, React 18, TypeScript. Route group `(app)` shares a shell (Navbar + Sidebar + `TelemetryProvider`). Landing (`/`) and `/download` have their own chrome. |
| Styling | Tailwind 3.4 utility classes inline in JSX; `app/globals.css` holds a few CSS variables (not wired to Tailwind), shared `.apex-*` typography classes, telemetry responsive rules. Two CSS modules (landing preview, catalog). |
| Tokens | 14 CSS variables existed but were barely referenced; components hard-coded ~505 hex values and ~280 `lime-*` utilities. No spacing, radius, motion or chart tokens. |
| Fonts | `next/font`: Manrope (display), IBM Plex Sans (body), IBM Plex Mono (data); all with Cyrillic. SVG charts referenced `'JetBrains Mono'`, which is never loaded → silent fallback to a different monospace. |
| Components | Primitives (`Button`, `Card`, `Badge`, `StatCard`) exist but are used in only ~10 places; most UI is bespoke inline markup. Logo tile duplicated in 4 places with 3 sizes. |
| Icons | `lucide-react` throughout (consistent family) but sizes vary 8–32 px with no rule; several emoji/glyphs used as UI (`✦`, `⚡`, `▲`, country flag emoji). |
| Charts | Hand-written SVG: `TelemetryChart`, `DeltaChart`, `LiveTrackMap`, `TrackHeatmap`, `TrackRenderer`, `GhostComparison`, Academy diagrams. No chart library (good for bundle). |
| Motion | Ad-hoc keyframes in CSS and Tailwind config; overshooting springs (`cubic-bezier(0.34,1.56,…)`), 10 s Ken Burns hero, perpetual pulses. Partial `prefers-reduced-motion` coverage. |
| i18n | `useCopy()` translates by catalog key or legacy Russian source string (`messages/catalog/{sources,en,ru}.json`, 1,962 entries) plus `messages/{en,ru}.json`. Robust, tested (`npm run test:i18n`). |
| Tests | `test:i18n` (catalog parity + translation behaviour) and `test-upload-lifecycle.cjs`. No ESLint config (`next lint` prompts interactively), no visual tests. |
| Performance | Telemetry route 292 kB first-load JS; every route carries both full message catalogs (~140 kB raw JSON) because `translate.ts` imports them statically. |
| Desktop | Tauri + Vite + React app in `desktop/` with its own Tailwind config; shares `shared/i18n`. |

## 2. Routes reviewed

`/` · `/telemetry` (idle, processing, error, loaded sample, post-analysis summary modal) · `/dashboard` · `/sessions` · `/academy` (catalog + lesson view) · `/tracks` · `/cars` · `/profile` (+ optional onboarding) · `/download` · `/engineer` (redirect stub) · API routes (not visual).

## 3. Findings

Severity: **P0** broken/unusable · **P1** major usability or consistency problem · **P2** important visual/interaction improvement · **P3** polish.

### P0

None found. Every route rendered without console errors or horizontal overflow at all seven viewports in both languages.

### P1

| # | Issue | Where | Evidence | Fix |
|---|---|---|---|---|
| 1.1 | **Telemetry traces are smoothed and decimated.** `TelemetryChart` keeps every 3rd sample then draws a Catmull-Rom spline. Short brake spikes can disappear and splines overshoot (e.g. throttle > 100 % between samples). Changes analytical meaning. | `components/charts/TelemetryChart.tsx` | `smoothPath()` | Draw exact polylines through every sample; when a lane has more samples than horizontal pixels, decimate by per-bucket min/max so peaks survive. |
| 1.2 | **Muted text fails WCAG AA.** `zinc-500` (#71717a) is 4.1:1 on the background; `zinc-600/700` used as text are 2.6:1 / 1.8:1. 199 occurrences. | Everywhere | contrast calc | Neutral ramp re-tuned: muted text 6.0:1; text uses of 600/700 promoted to muted. |
| 1.3 | **Labels as small as 7–9 px.** 43 text instances below 10 px (metrics bar, track map legends, chart axis). | Telemetry, track map, cards | screenshots | 11 px minimum for HTML text (`text-2xs`), 10 px minimum for SVG axis text. |
| 1.4 | **Post-analysis modal is not a dialog.** No `role="dialog"`, no `aria-modal`, no Escape, focus not moved or trapped, background still tabbable. | `telemetry/components/WowScreen.tsx` | source + keyboard test | Dialog semantics, initial focus, Escape to close, focus trap, return focus. |
| 1.5 | **Unknown tracks presented as Monza.** When the filename matches no circuit and the lap cannot reconstruct its own path, the map falls back to Monza geometry *and labels it "MONZA 5.79 km"*. The built-in sample shows this. | `LiveTrackMap.tsx`, `telemetry/page.tsx` | baseline screenshot | Label the fallback as a schematic outline and show the detected (unknown) track name. |
| 1.6 | **Landing sections invisible until scrolled / without JS.** `Reveal` renders `opacity:0` server-side; content is hidden for no-JS, slow hydration, print and full-page capture (baseline full-page screenshot shows empty sections). | `components/landing/Reveal.tsx` | baseline `en_1440x900_home.png` | Render visible by default; only below-the-fold blocks animate after hydration. |
| 1.7 | **Upload screen under-explains.** Only "CSV · JSON · .ld" — no channel requirements, no "what happens next", no difference between sample and own data; errors use a single red line; desktop-session open failure uses `alert()`. | `/telemetry` idle/error | screenshot | Structured onboarding panel: formats per simulator, required/optional channels, privacy note, next steps; specific error guidance; inline error instead of `alert`. |
| 1.8 | **Lime used for everything.** Lap time, speed trace, borders, CTA, active nav, "Windows app" outline, good scores, sample badge. Accent loses meaning; primary action is not unique. | Global | 276 `lime-*` usages | Lime reserved for primary action, active/selected state and brand; data uses neutral/channel colours. |
| 1.9 | **Score rings and delta use only red vs green.** Gains/losses indistinguishable for red-green colour-vision deficiency. | Metrics bar, `DeltaChart`, insights | source | Gain colour moved to teal (luminance-separated), explicit `+`/`−` signs, arrows and text labels. |
| 1.10 | **Nested interactive elements.** `<Link><button>` for profile avatar; `<Link><span>` CTAs everywhere (not a11y-broken but inconsistent focus rings). | Navbar, landing | source | Single interactive element with shared `buttonVariants`. |

### P2

| # | Issue | Where | Fix |
|---|---|---|---|
| 2.1 | No design-token system bridging CSS and Tailwind; colours, radii, motion hard-coded. | Global | Semantic tokens in `globals.css`, Tailwind colours/radii/durations resolve to them. |
| 2.2 | Radii inconsistent (`rounded-md` → `rounded-3xl`, 7 values; cards 12–24 px). | Global | Tightened scale (4/6/8/10/12/14 px). |
| 2.3 | Letter-spacing excessive on micro-labels (`tracking-widest`, 0.15–0.2 em). | Global | 0.06 em for mono labels, 0.08 em eyebrows. |
| 2.4 | Sidebar: telemetry item styled as a glowing bordered pill unlike other items; flat list of 8 links with no grouping. | `Sidebar.tsx` | Uniform items, accent rail for active, grouped Analyse / Learn / Reference. |
| 2.5 | Metrics bar packs 13 data points into one scrolling row with 8 px labels; lap time rendered in brand lime. | Telemetry | Grouped cells, consistent label/value styles, delta with sign + arrow. |
| 2.6 | Right-panel tabs use decorative glyph (`План ✦`) and a centred quarter-width underline; not ARIA tabs. | Telemetry | `role="tablist"` / `tab` / `tabpanel`, full-width underline. |
| 2.7 | Chart fonts reference unloaded JetBrains Mono; axis labels 8.5 px `#52525b` (2.6:1). | Charts | `var(--font-mono)`, 10 px, AA-contrast axis text. |
| 2.8 | Reference trace hard to separate (same hue at 35 % opacity, dashed) and its fill overpaints the user fill. | `TelemetryChart` | Neutral grey dashed reference, no reference fill, explicit legend. |
| 2.9 | Track map overlay: neon glow filters, rainbow speed legend in 7 px text, pulse dot. | `LiveTrackMap` | Readable overlay labels; pulse removed. |
| 2.10 | Language switch looks like a separate bordered widget with a backdrop blur. | All headers | Quiet segmented control. |
| 2.11 | Landing: features shown as 3 identical icon cards; workflow as 3 identical cards; footer is a single line. | `/` | Alternating feature rows, connected workflow steps, multi-column footer. |
| 2.12 | Hero "APEX" set twice (wordmark in nav + 80 px text) before the value proposition; three different type sizes compete. | `/` | One headline hierarchy. |
| 2.13 | Overshooting "bouncy" easing and 10 s Ken Burns zoom contradict the "precise" brand. | Global | Standard/emphasized easing tokens, ≤ 240 ms UI motion. |
| 2.14 | No skip link; `main` landmark not targetable. | App shell | Skip link + `#main-content`. |
| 2.15 | Processing state: two fake bouncing-dot steps, spinner with no live region. | Telemetry | Determinate step list with `role="status"`. |

### P3

| # | Issue | Fix |
|---|---|---|
| 3.1 | Emoji/glyph UI (`⚡`, `✦`, `▲`) | Lucide icons or text. |
| 3.2 | Custom scrollbar track in `#18181b` creates visible gutters | Transparent track, thin thumb. |
| 3.3 | Hard-coded Russian/English fallbacks inside components (`"Трасса"`, age strings) | Catalog keys where touched. |
| 3.4 | Selection colour default blue | Accent-tinted selection. |
| 3.5 | `lib/academy/content.ts.bak` committed | Left untouched (not part of the design scope); noted. |

## 4. Responsive notes

- 390/375 px: telemetry already switches to Overview / Charts / Track map / Analysis tabs (good foundation). Active tab was a full lime slab — visually heavier than the primary CTA.
- 768×1024: app shell sidebar becomes a top "Menu" disclosure; adequate.
- Charts keep a fixed pixel height while width shrinks, so at 390 px the SVG text scales down to ~4 px equivalents. Fix: chart text sized in CSS pixels relative to rendered width.

## 5. Localisation notes

- Russian strings are 10–35 % longer; buttons generally wrap acceptably. The channel chips abbreviate Russian labels (`СКОР`) — acceptable but inconsistent with English full words.
- Metrics bar labels in Russian (`ВАШ КРУГ`) use letter-spaced caps; Cyrillic caps with wide tracking read poorly — tracking reduced.

## 6. Priorities

1. Chart accuracy (1.1) and honesty of labels (1.5).
2. Contrast, minimum type size, dialog semantics (1.2–1.4).
3. Token system and accent discipline (1.8, 2.1–2.3).
4. Workspace hierarchy and upload onboarding (1.7, 2.5–2.8).
5. Landing composition, Academy/Download polish, motion (1.6, 2.11–2.13).

---

# Phase II — Independent critical review (2026-11-30)

Reviewed the Phase I implementation in the rendered product (Chromium, production build) as a Creative Director and against real data rather than only the 101-row sample.

## Findings

| # | Sev | Finding | Evidence | Resolution |
|---|---|---|---|---|
| II.1 | P0 | **Chart fidelity claim was false.** Phase I drew every *resampled* point, but `buildChartChannels` interpolates at N evenly spaced distances, so single-sample events between grid points vanish on 60–100 Hz exports (6–10k rows). The landing page repeated the claim. | `npm run test:charts` assertion 1: an 85 % single-sample brake spike is absent from the 600-point grid | Distance-binned min/max envelope of raw samples drawn by the chart (display only); fidelity test; live-DOM check shows a 54 px spike |
| II.2 | P0 | **Fabricated ranking on Dashboard.** `computeRank` simulates a population ("≈4,800 drivers") and shows "Top N %", inverted. | `lib/ranking/system.ts` | Removed from all UI |
| II.3 | P1 | Dashboard compared lap time with the previous lap **on any track**. | `dashboard/page.tsx` | Only same recognised track |
| II.4 | P1 | Secondary pages each had their own header grammar (lime caps eyebrows, counters in boxes, centred cards). | screenshots | Shared `PageHeader`/`AppPage`/`SectionHeading` |
| II.5 | P1 | Dead control: "Download" button in the Sessions desktop hint had no action. | source | Link to `/download` |
| II.6 | P1 | Onboarding overlay (first visit to Profile) had no dialog semantics and still used the old "AP" tile. | axe + keyboard | `useDialog`, brand mark |
| II.7 | P1 | Metric bar clipped/overlapped at 1440 px with a reference lap (9k-row file). | screenshot | Reference folded under lap time; non-shrinking cells |
| II.8 | P1 | i18n catalogs ≈ 134 kB gz on every route; 46 % is Academy lesson text used only on `/academy`. | chunk analysis | Route-loaded Academy catalog (−45 kB on every other route) |
| II.9 | P1 | `translateText` regex matching dominated workspace render time (114 ms self time at 4× CPU). | CPU profile | Bounded per-language memo |
| II.10 | P2 | Hero was a generic "photo + headline" composition showing no telemetry; sections all shared one eyebrow/title/intro rhythm. | creative review | Real sample-lap trace as hero signature; numbered chapter system |
| II.11 | P2 | Product screenshot squeezed to ~680 px, unreadable. | screenshot | Full-width showcase |
| II.12 | P2 | Profile deletion was one irreversible click. | source | Confirmation step |
| II.13 | P2 | Hero text entrance animated from opacity 0, excluding the headline from LCP. | LCP element trace | Text visible on first paint |
| II.14 | P2 | Horizontally scrollable tables not keyboard-focusable on mobile. | axe `scrollable-region-focusable` | Focusable labelled regions |
| II.15 | P3 | "Top-0 improvement focus", zero deltas printed as "−0.000", Russian "4 машин". | real-data screenshots | Fixed |

---

# Phase III — Targeted review before release (2026-11-30)

Baseline for this phase: `c089635` (end of Phase II). Reviewed with a 100 Hz, 9,000-row test lap and a two-lap comparison (reference present), not only the built-in sample.

| # | Sev | Finding | Evidence | Resolution |
|---|---|---|---|---|
| III.1 | P1 | Phase II envelope drew each bin's min/max **at the bin centre** and connected max→min across bins: true distances were snapped to a grid and transitions could be drawn that never occurred; zooming could never show raw samples. | code review of `display.ts` / `envelopePath` | M4 (first/min/max/last per pixel column) at recorded distance and order; every recorded sample once ≤ 2 samples per pixel; 9-case `test:charts` |
| III.2 | P1 | **Cursor HUD and track map read values by sample index**, the charts by lap distance — at the same cursor the HUD showed a different place on track (e.g. 209 vs 195 km/h on the sample). | side-by-side readouts | All readouts interpolate by recorded distance (`valueAt`); verified equal at every corner jump |
| III.3 | P1 | **Sectors shown out of order** with a reference lap: `lib/coach/voice.ts` sorted `result.sectors` **in place** while picking the best sector, mutating analyser output for every consumer. | lap-comparison capture showed S2, S3, S1 | Sort a copy (no value changes); metric bar orders by index |
| III.4 | P1 | Rainbow speed scale on the map: luminance not monotonic (faster could look darker), 2.1:1 minimum contrast, red/green semantics collide with brake/loss and brand. | luminance measurement | Truncated cividis (monotonic, ≥ 3.6:1) with numeric km/h legend; diverging delta ribbon |
| III.5 | P1 | Unrecognised tracks fell back to **Monza's corner list** (names like "Lesmo 2" in keyboard navigation). | map keyboard status | Corners detected in the lap are used when the track is unknown |
| III.6 | P1 | Track map not keyboard-operable; information conveyed by colour only. | keyboard test | One tab stop, lap/corner navigation, position text + live region |
| III.7 | P1 | No zoom/selection on charts; distance axis in % only. | — | Synchronised zoom/select/pan, km axis, overview, keyboard/buttons |
| III.8 | P2 | Generic UI templates (`At {0}`, `С {0}`, `{0} – {1}`) leaked into the pattern translator and rewrote unrelated sentences beginning with "На …"/"С …". | equivalence harness over 13,486 inputs | Plain labels with values appended in code |
| III.9 | P2 | Sample-lap longest task 259 ms (Phase II) vs 201 ms baseline: map path rebuilt 6+ times and one `<line>` per track point; translation misses. A new chart pipeline then raised the 9k-row task to 273 ms (three hidden per-channel charts rendering). | source-mapped CPU profiles | Cached paths, colour-run batching, literal prefilter, lazily mounted channel charts → 131 ms / 189 ms |
| III.10 | P2 | Academy lesson stage: 14 px dim body text, decorative labels, emoji tab labels, hover scaling. | lesson captures | Reading measure and size, system labels, icons |
| III.11 | P3 | Test fixtures used in Phase II reviews oscillated throttle every sample (rendered as solid blocks); test reference laps persisted in the local reference store between runs. | lap-comparison capture | Fixture rebuilt from a speed-profile model; store cleaned before captures (sandbox-only data) |
