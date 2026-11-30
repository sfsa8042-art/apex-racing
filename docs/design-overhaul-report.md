# APEX Racing — Design Overhaul Report

Branch `claude/apex-racing-design-overhaul-3kyyma` · baseline `2fd603a` · Phase I `56cfdce` · Phase II: this branch's head. Nothing was deployed.

Companion documents: [`design-audit.md`](design-audit.md) (Phase I audit + Phase II critical review) · [`design-system.md`](design-system.md) · [`design-overhaul-plan.md`](design-overhaul-plan.md) · [`screenshots/`](screenshots/) (`baseline/`, `phase1/`, `phase2/`, identical file names).

---

## 1. Summary

**Phase I** built the token system and accent discipline. It made contrast and type accessible, rebuilt the analysis workspace and upload flow, and recomposed the public pages.

**Phase II** started from an independent critical review of Phase I in the rendered product, run with realistic data (a 9,000-row lap) rather than only the 101-row sample. That review found:

- **One false claim:** Phase I said "every sample is drawn" in the charts.
- **One fabricated statistic:** a simulated driver rank on the dashboard.
- **Several issues that only appear with real data**, such as the metric bar clipping at 1440 px once a reference lap is loaded.

Phase II fixed these, gave every secondary page a dedicated design pass, and created an ownable landing identity (a real telemetry trace and numbered chapters). It also cut first-load JS on every non-Academy route **below the original baseline**.

The analytical engine is untouched. `lib/telemetry/{analyzer,parser,delta,diagnostics,segments,…}`, `lib/patterns`, the types and the API routes are identical to baseline. Two things in the data path changed, both display-only: chart resolution, and a raw-sample envelope used only for drawing.

## 2. Phase II — investigated questions

### 2.1 "Every sample is rendered" vs "300 → 600 points"

- **Finding:** the Phase I claim was **inaccurate**. `buildChartChannels` → `resampleByDistance` linearly interpolates each lap at N evenly spaced distances. The chart drew every *interpolated* point. On real exports (60–100 Hz → 6–10k rows) about 90 % of samples were never drawn, and a single-sample event between grid points disappeared at N = 300 **and** N = 600. Raising N only lowers the odds of losing an event; it doesn't guarantee anything.
- **Fix (display only):** `lib/telemetry/display.ts` builds, for each of the 600 aligned points, the min and max of all raw samples whose distance falls in that point's bin. The chart draws through those extremes in recorded order, and merges bins per pixel by min-of-min / max-of-max. The cursor readout still shows the interpolated value at that distance.
- **Evidence:** `npm run test:charts` checks four things:
  1. The 600-point grid alone loses an 85 % single-sample brake spike. This documents the original issue.
  2. With the envelope, the brake spike, a throttle lift and a speed dip all survive, and every one of 9,000 raw samples lies within its bin's envelope.
  3. The envelope never exceeds recorded extremes.
  4. `buildChartChannels` output is byte-identical with and without the envelope step.

  A browser check on the production build measures the spike as a 54 px vertical stroke in the live brake lane.
- The landing copy now says "Every recorded sample represented — nothing smoothed".

### 2.2 First-load JavaScript

- **Profiled:** the shared chunk with the i18n catalogs was **134 kB gzipped on every route**. 46 % of the catalog is Academy lesson text, which only `/academy` renders. Phase I/II's own copy additions were ~6–8 kB of it.
- **Fix:** lesson bodies moved to `messages/catalog/academy/*` and are registered by `shared/i18n/academy.ts`, which only the Academy page imports. Module titles, module descriptions and lesson titles stay in core, because the landing page, insights and dashboard display them. The translator rebuilds its index deterministically and never mutates the imported JSON.
- **Correctness:** every catalog string (source/en/ru, plus filled templates and keys) translated the same in both languages before and after the split: **13,460 translations, 0 differences**. `test:i18n` now checks parity per catalog and that each key lives in exactly one catalog. In the browser, a client-side navigation into Academy renders an English lesson with no untranslated Russian.

| First-load JS (kB) | Baseline | Phase I | **Phase II** |
|---|---:|---:|---:|
| `/` | 234 | 246 | **205** |
| `/telemetry` | 292 | 308 | **266** |
| `/dashboard` | 262 | 269 | **228** |
| `/sessions` | 230 | 238 | **196** |
| `/download` | 230 | 239 | **196** |
| `/tracks` | 244 | 252 | **210** |
| `/cars` | 238 | 245 | **204** |
| `/profile` | 253 | 261 | **220** |
| `/academy` | 258 | 266 | 270 |

### 2.3 Sample-lap processing latency

- **Profiled before optimising** (CDP CPU profiles at 4× throttle, and stage timing in Node).
  - On the sample lap, the largest self-time was `translateText` (114 ms): uncached regex matching against hundreds of templates on every render.
  - On a 9k-row lap, parse ≈ analyse ≈ 25 ms each unthrottled. ×4 throttle plus cold JIT put ~340–420 ms into a single task.
- **Fixes:**
  - A bounded per-language memo for `translateText`. It's safe because the function is pure over static catalogs, and the memo is cleared whenever a catalog registers.
  - Yields to the main thread between analysis stages, each followed by the existing cancellation check. The upload-lifecycle test still passes unchanged.
- **Web Worker:** evaluated and not adopted. Worker bootstrap plus structured-clone of 9k rows would cost about as much as the computation it offloads.

## 3. Phase II — what changed

- **Secondary pages.** Shared `PageHeader`/`AppPage`/`SectionHeading`.
  - **Dashboard:** rebuilt around the latest analysis (measured vs derived metrics), recent laps, progress and the next step. The fabricated rank is removed, and lap-time change only compares laps on the same track.
  - **Sessions:** header actions, a stats strip, a segmented filter, skeleton loading, an empty state that offers both upload paths, and the dead "Download" button fixed.
  - **Tracks/Cars:** the catalog CSS module is now tokenised (no hard-coded palette, radii on the scale) and uses the shared header.
  - **Profile:** an identity header, a note that data stays in this browser, a score trend in neutral ink, and a confirmation before delete.
  - **Onboarding:** now an accessible dialog.
- **Landing.**
  - The hero signature draws the built-in sample lap's real speed/throttle/brake traces (parsed on the server, labelled as sample).
  - A numbered chapter system (01 Platform → 06 Project) runs through all sections.
  - The product screenshot is full-width.
  - Hero copy is visible on first paint, so the headline is now the LCP element.
- **Workspace.**
  - The metric bar fits at 1440 px with a reference lap: the reference time sits under the lap time, and cells no longer shrink.
  - Zero deltas are written as `±0.000`.
  - The sample note sits inline in the toolbar on wide screens.
  - The empty-plan subtitle ("Top-0") is fixed.
- **Microinteractions.** A tab indicator that grows in, 1 px pressed states on buttons and chips, and CSS tooltips (hover and keyboard focus) on icon-only controls. All of it follows the reduced-motion contract.
- **Accessibility.** The onboarding dialog, and scrollable tables that are now keyboard-focusable labelled regions.

## 4. Validation (final production build, Chromium)

| Check | Result |
|---|---|
| `next build` | Pass |
| `tsc --noEmit` | Pass |
| ESLint (`next/core-web-vitals`) | 0 errors; 5 warnings, all in pre-existing files untouched by the overhaul |
| `npm run test:i18n` | Pass — 2,179 entries across both catalogs, all 29 lessons |
| `npm run test:charts` | Pass (new) |
| `scripts/test-upload-lifecycle.cjs` | Pass (unchanged test) |
| Browser journeys, Phase I suite | 16/16 — upload errors, dialog focus/trap/Escape, keyboard chart scrub in physical units, ARIA tabs, Academy deep link, mobile nav, skip link, language switch, no page errors |
| Browser journeys, Phase II suite | 13/13 — spike visible in live chart, dashboard after a real upload (client-side navigation), no rank shown, onboarding dialog + Escape, profile create, delete confirmation and cancel, Sessions empty-state links, tooltip on keyboard focus, Russian after switch, no page errors |
| Screenshot sweep | 110 captures, 10 routes/states × 7 viewports EN + 3 RU: no horizontal overflow, no console errors |
| Equivalence of translation output | 13,460 / 13,460 identical |

Two journey checks failed on their first run. Both were test-script errors (one waited too briefly; one checked the wrong route) and were corrected. No product change was needed for them.

### Accessibility (axe-core 4.10, WCAG 2.0/2.1/2.2 A + AA rules)

| | Baseline | Phase I | **Phase II** |
|---|---:|---:|---:|
| States audited | 8 | 8 | **52** (9 routes + onboarding, summary dialog, analysis and dashboard-with-history states; EN/RU × 1440/390) |
| Violations | 43 | 0 | **0** |

Phase II's wider sweep first found 4 violations, two keyboard-unreachable scrollable tables on mobile, each in EN and RU. Both were fixed before the final run.

### Performance (interleaved baseline / Phase I / Phase II, 4× CPU, 10 Mbps / 40 ms, median of 5)

| Metric | Baseline | Phase I | **Phase II** |
|---|---:|---:|---:|
| LCP `/` | 524 ms | 564 ms | 552 ms |
| LCP `/telemetry` | 428 ms | 448 ms | 444 ms |
| LCP `/academy` | 432 ms | 484 ms | 484 ms |
| LCP `/dashboard` | 428 ms | 428 ms | 428 ms |
| CLS (all routes) | ≤ 0.001 | 0 | 0 |
| 9k-row lap: longest main-thread task | 377 ms | 360 ms | **151 ms** |
| 9k-row lap: slowest input event during processing | 96 ms | 104 ms | **56 ms** |
| Sample lap: click event duration | 72 ms | 88 ms | **64 ms** |
| Sample lap: longest task | 176 ms | 206 ms | 233 ms |

- **LCP** is within run-to-run noise (about ±40 ms on this shared machine) and far below 2.5 s.
- **Sample lap longest task:** it grew. It is now the React render of a richer workspace, not computation, and the interaction itself (64 ms) stays under 200 ms. These are lab numbers on one machine, not field data.

## 5. Screenshots

`docs/screenshots/{baseline,phase1,phase2}/` hold 34 matched states each, reduced to JPEG 960/390 px wide with long pages cropped at 3,600 px:

- **Routes:** Home, Telemetry (upload and sample analysis), Dashboard, Sessions, Academy, Tracks, Cars, Profile, Download.
- **Viewports:** 1440×900 and 390×844.
- **Languages:** English and Russian (Russian omits Tracks/Cars/Profile).

Note that baseline and Phase I Dashboard captures have local history from earlier steps in the same capture context. The full raw sets (330 PNGs) were produced by the capture harness and are not committed.

## 6. Scorecard (self-assessed against observable evidence)

| Category | Max | Phase I | **Phase II** | Evidence / remaining weakness |
|---|---:|---:|---:|---|
| Visual quality & brand | 15 | 13 | **14** | Ownable signature (real telemetry trace), chapter system, every page on one structure. Hero still relies on a licensed third-party photograph; lesson-stage components not re-composed. |
| Design-system consistency | 15 | 13 | **14** | Shared page structure, tokenised catalog module, onboarding aligned. Much markup still uses inline utilities rather than primitives; desktop (Tauri) UI not aligned. |
| Typography & hierarchy | 10 | 9 | **9** | 11 px floor, consistent label/value system, no clipping at 1440 px. Lesson-stage components keep some legacy caps/mono styling. |
| User experience | 15 | 13 | **14** | Dashboard IA, two-path empty states, delete confirmation, deep links, honest comparisons. No chart zoom/brush; mobile workspace remains long. |
| Telemetry & data viz | 15 | 14 | **14** | Raw-sample fidelity now proven by test and live check. Phase I's 14 was too high given the false claim (it would have been 12). Track-map speed scale is still a rainbow ramp; no zoom. |
| Responsive | 10 | 9 | **9** | 0 overflow across 7 viewports EN + 3 RU, 10 routes/states. Mobile metric bar stays dense; Chromium only. |
| Accessibility | 10 | 9 | **9** | axe 0 across 52 states; dialogs, tabs, keyboard chart, focusable scroll regions, tooltips on focus. No screen-reader pass; SVG track map not keyboard-operable. |
| Motion & interaction | 5 | 5 | **5** | Token motion, grow-in tab indicator, pressed states, no layout shift, reduced-motion contract, first-paint hero copy. |
| Performance | 5 | 3 | **4** | −34 to −45 kB first-load JS vs Phase I on every non-Academy route (below baseline); real-lap long task 377 → 151 ms; LCP/CLS flat. Sample render task 233 ms; i18n still ~82 kB gz on every route. |
| **Total** | **100** | 88 | **92** | Below the 95 target — see §7. |

## 7. Limitations and what could not be verified

- **95/100 not reached.** The remaining points need work that can't be closed honestly here:
  - cross-engine verification (see below);
  - a real screen-reader pass;
  - chart zoom/brush and a keyboard-operable track map;
  - a perceptual speed colour scale (a deliberate product decision, since users may know the current colours);
  - migrating the remaining inline markup to primitives and aligning the desktop app.
- **Firefox and WebKit: not tested.** Only Chromium is installed in this environment, and installing other Playwright browsers is not permitted. No claim is made about Firefox/Safari rendering or behaviour.
- **Screen readers: not tested.** Only automated (axe) and keyboard checks were performed.
- **Desktop (Tauri) app:** not built or changed. `desktop/` shares `shared/i18n`, whose public API (`translateText`, `LanguageSwitch`, `useCopy`) is unchanged. The desktop UI does not render Academy lessons, so the catalog split doesn't affect it. `npm run build` in `desktop/` was not run.
- **GitHub Releases** are unreachable from this sandbox, so the Download page was verified in its "no release / fetch failed" states only.
- **The built-in sample lap is synthetic demo data.** It ships with the app and is labelled as sample everywhere it appears, including the hero.
- `lib/ranking/system.ts` still contains the simulated-rank computation. It is no longer displayed anywhere, and removing it was out of scope (non-visual logic).
- `lib/academy/content.ts.bak` remains in the repository (out of scope).

## 8. Recommended next steps

1. Test in Firefox and Safari/WebKit and with VoiceOver/NVDA; fix whatever they surface.
2. Chart zoom/brush with synchronised track-map highlighting; keyboard-operable track map.
3. A perceptually uniform sequential speed scale (needs a product decision).
4. Split remaining large catalog namespaces (`extra`, `analysis`) by route the same way, if field data shows bundle size matters.
5. Move remaining inline component markup onto primitives; align the Tauri UI with the token file.
6. Turn the capture harness into Playwright visual-regression tests.

## 9. Recovering the branch (if GitHub access is still unavailable)

All work is committed locally on `claude/apex-racing-design-overhaul-3kyyma`. Pushing from this session was refused with HTTP 403 because Claude has no access to `sfsa8042-art/apex-racing`. To recover:

1. Reconnect GitHub at https://claude.ai/connect-github and install the Claude GitHub App on the repository (or ask a repository owner to).
2. Push the branch from a session that has access: `git push -u origin claude/apex-racing-design-overhaul-3kyyma`.
