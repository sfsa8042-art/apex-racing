# Phase IV — before/after visual review

Product state: branch `claude/apex-racing-design-overhaul-3kyyma` after the Phase IV art-direction commits (last product change `632c48f`). **Before** = release candidate `e7e2909` (the Phase III package in `../screens/` and `../states/`, captured from identical product code at `6b91770`, plus `before/en-desktop-00-landing-hero.png` captured at `e7e2909`).

Captured with Chromium (Playwright 1.63, headless, device scale factor 1) from a local production build. Screenshots are unmodified; comparison sheets place an unmodified before and after side by side at 50 % (desktop) or 100 % (phone) scale, cropped only in height where noted in the sheet title.

> **All telemetry shown is synthetic** — the built-in sample lap or generated test fixtures (`spike_lap.csv`, `monza_pb_a.csv`, `monza_pb_b.csv`; "Monza" is only in the file name). Lap times, scores, findings and the dashboard progression illustrate the interface; they are not real driving results.

## Comparisons (`comparisons/`)

| Sheet | What to look at |
|---|---|
| `01-landing-hero.png` | Headline no longer over the car; car undimmed; APEX eyebrow; apex markers on the trace; photo credit |
| `02-landing-full.png` | Section rhythm; product plate regenerated (no rainbow map) and annotated; editorial process list; CTA |
| `03-landing-mobile-ru.png` | Phone composition in Russian: photo band above the copy; legible plate crop |
| `04-upload.png` | Primary "Choose a file"; expected-file example |
| `05-workspace-sample.png` | Metric bar hierarchy (scores as numbers + bars), map labels, merged channel toolbar |
| `06-lap-comparison.png` | Reference trace, sector deltas under times, potential metric, ruled action plan |
| `07-track-map-keyboard.png` | Corner labels 11–12 px (were 4–5 px), T1 badge, cursor sync |
| `08-zoomed-chart.png` | Zoomed recorded-sample view with the merged toolbar |
| `09-dashboard.png` | Same-circuit progression: PB, change, score trend, qualification |
| `10-sessions.png` | Unboxed empty state with flow; one primary action |
| `11-tracks.png` | Photograph-led detail, display title, neutral sector hues |
| `12-cars.png` | Photograph-led detail, specification hierarchy, selection rule |
| `13-profile.png` | Purpose list instead of repeated storage note |
| `14-academy.png` | Learning roadmap; theory/practice stepper |
| `15-academy-lesson.png` | Apex diagram redrawn as a real corner and fitted to its frame |
| `16-workspace-mobile-ru.png` | Phone, Russian: map badge inside the frame, toolbar without wrapping |

## After screenshots (`after/`, 74 files)

| File | Route | Viewport | Lang | State | Synthetic telemetry |
|---|---|---|---|---|---|
| `en-desktop-00-landing-hero.png` | `/` | 1440×900 | EN | Landing first screen | yes |
| `en-mobile-00-landing-hero.png` | `/` | 390×844 | EN | Landing first screen, phone | yes |
| `en-desktop-17-credits.png` | `/credits` | 1440×900 full page | EN | Photo credits (new page) | — |
| `en-desktop-05b-lap-comparison-rail-collapsed.png` | `/telemetry` | 1440×900 | EN | Lap comparison with the sidebar collapsed to the icon rail (synthetic fixtures) | yes |
| `en-desktop-01-landing.png` | `/` | 1440×900 | EN | Full page | yes |
| `en-desktop-02-telemetry-upload.png` | `/telemetry` | 1440×900 | EN | Upload (idle) | — |
| `en-desktop-03-workspace-sample.png` | `/telemetry` | 1440×900 | EN | Workspace — built-in sample lap (diagnostic mode) | yes |
| `en-desktop-04-workspace-hires.png` | `/telemetry` | 1440×900 | EN | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) | yes |
| `en-desktop-05-lap-comparison.png` | `/telemetry` | 1440×900 | EN | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) | yes |
| `en-desktop-06-findings-insights.png` | `/telemetry` | 1440×900 | EN | Comparison — Insights tab, first finding expanded | yes |
| `en-desktop-07-track-map-keyboard.png` | `/telemetry` | 1440×900 | EN | Track map focused, keyboard on second corner (cursor synced to charts) | yes |
| `en-desktop-08-dashboard.png` | `/dashboard` | 1440×900 | EN | With local history | yes (history from synthetic laps) |
| `en-desktop-09-sessions.png` | `/sessions` | 1440×900 | EN | No saved uploads (server store empty) | — |
| `en-desktop-10-tracks.png` | `/tracks` | 1440×900 | EN | Default selection | — |
| `en-desktop-11-cars.png` | `/cars` | 1440×900 | EN | Default selection | — |
| `en-desktop-13-academy.png` | `/academy` | 1440×900 | EN | Catalog + first module | — |
| `en-desktop-15-download.png` | `/download` | 1440×900 | EN | No release published / unreachable | — |
| `en-desktop-12-profile.png` | `/profile` | 1440×900 | EN | No profile yet (onboarding previously dismissed) | — |
| `en-desktop-14-academy-lesson.png` | `/academy` | 1440×900 | EN | Lesson view — concept stage | — |
| `en-mobile-01-landing.png` | `/` | 390×844 | EN | Full page | yes |
| `en-mobile-02-telemetry-upload.png` | `/telemetry` | 390×844 | EN | Upload (idle) | — |
| `en-mobile-03-workspace-sample.png` | `/telemetry` | 390×844 | EN | Workspace — built-in sample lap (diagnostic mode) | yes |
| `en-mobile-03b-workspace-sample-map.png` | `/telemetry` | 390×844 | EN | Workspace — sample, mobile view: Track map | yes |
| `en-mobile-03c-workspace-sample-analysis.png` | `/telemetry` | 390×844 | EN | Workspace — sample, mobile view: Analysis | yes |
| `en-mobile-04-workspace-hires.png` | `/telemetry` | 390×844 | EN | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) | yes |
| `en-mobile-05-lap-comparison.png` | `/telemetry` | 390×844 | EN | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) | yes |
| `en-mobile-08-dashboard.png` | `/dashboard` | 390×844 | EN | With local history | yes (history from synthetic laps) |
| `en-mobile-09-sessions.png` | `/sessions` | 390×844 | EN | No saved uploads (server store empty) | — |
| `en-mobile-10-tracks.png` | `/tracks` | 390×844 | EN | Default selection | — |
| `en-mobile-11-cars.png` | `/cars` | 390×844 | EN | Default selection | — |
| `en-mobile-13-academy.png` | `/academy` | 390×844 | EN | Catalog + first module | — |
| `en-mobile-15-download.png` | `/download` | 390×844 | EN | No release published / unreachable | — |
| `en-mobile-12-profile.png` | `/profile` | 390×844 | EN | No profile yet (onboarding previously dismissed) | — |
| `en-mobile-14-academy-lesson.png` | `/academy` | 390×844 | EN | Lesson view — concept stage | — |
| `en-mobile-16-mobile-navigation.png` | `/dashboard` | 390×844 | EN | Mobile navigation open | — |
| `ru-desktop-01-landing.png` | `/` | 1440×900 | RU | Full page | yes |
| `ru-desktop-02-telemetry-upload.png` | `/telemetry` | 1440×900 | RU | Upload (idle) | — |
| `ru-desktop-03-workspace-sample.png` | `/telemetry` | 1440×900 | RU | Workspace — built-in sample lap (diagnostic mode) | yes |
| `ru-desktop-04-workspace-hires.png` | `/telemetry` | 1440×900 | RU | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) | yes |
| `ru-desktop-05-lap-comparison.png` | `/telemetry` | 1440×900 | RU | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) | yes |
| `ru-desktop-06-findings-insights.png` | `/telemetry` | 1440×900 | RU | Comparison — Insights tab, first finding expanded | yes |
| `ru-desktop-07-track-map-keyboard.png` | `/telemetry` | 1440×900 | RU | Track map focused, keyboard on second corner (cursor synced to charts) | yes |
| `ru-desktop-08-dashboard.png` | `/dashboard` | 1440×900 | RU | With local history | yes (history from synthetic laps) |
| `ru-desktop-09-sessions.png` | `/sessions` | 1440×900 | RU | No saved uploads (server store empty) | — |
| `ru-desktop-10-tracks.png` | `/tracks` | 1440×900 | RU | Default selection | — |
| `ru-desktop-11-cars.png` | `/cars` | 1440×900 | RU | Default selection | — |
| `ru-desktop-13-academy.png` | `/academy` | 1440×900 | RU | Catalog + first module | — |
| `ru-desktop-15-download.png` | `/download` | 1440×900 | RU | No release published / unreachable | — |
| `ru-desktop-12-profile.png` | `/profile` | 1440×900 | RU | No profile yet (onboarding previously dismissed) | — |
| `ru-desktop-14-academy-lesson.png` | `/academy` | 1440×900 | RU | Lesson view — concept stage | — |
| `ru-mobile-01-landing.png` | `/` | 390×844 | RU | Full page | yes |
| `ru-mobile-02-telemetry-upload.png` | `/telemetry` | 390×844 | RU | Upload (idle) | — |
| `ru-mobile-03-workspace-sample.png` | `/telemetry` | 390×844 | RU | Workspace — built-in sample lap (diagnostic mode) | yes |
| `ru-mobile-03b-workspace-sample-map.png` | `/telemetry` | 390×844 | RU | Workspace — sample, mobile view: Track map | yes |
| `ru-mobile-03c-workspace-sample-analysis.png` | `/telemetry` | 390×844 | RU | Workspace — sample, mobile view: Analysis | yes |
| `ru-mobile-04-workspace-hires.png` | `/telemetry` | 390×844 | RU | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) | yes |
| `ru-mobile-05-lap-comparison.png` | `/telemetry` | 390×844 | RU | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) | yes |
| `ru-mobile-08-dashboard.png` | `/dashboard` | 390×844 | RU | With local history | yes (history from synthetic laps) |
| `ru-mobile-09-sessions.png` | `/sessions` | 390×844 | RU | No saved uploads (server store empty) | — |
| `ru-mobile-10-tracks.png` | `/tracks` | 390×844 | RU | Default selection | — |
| `ru-mobile-11-cars.png` | `/cars` | 390×844 | RU | Default selection | — |
| `ru-mobile-13-academy.png` | `/academy` | 390×844 | RU | Catalog + first module | — |
| `ru-mobile-15-download.png` | `/download` | 390×844 | RU | No release published / unreachable | — |
| `ru-mobile-12-profile.png` | `/profile` | 390×844 | RU | No profile yet (onboarding previously dismissed) | — |
| `ru-mobile-14-academy-lesson.png` | `/academy` | 390×844 | RU | Lesson view — concept stage | — |
| `ru-mobile-16-mobile-navigation.png` | `/dashboard` | 390×844 | RU | Mobile navigation open | — |
| `state-01-onboarding-dialog.png` | `/profile` | 1440×900 | EN | First visit — onboarding dialog | — |
| `state-02-upload-error.png` | `/telemetry` | 1440×900 | EN | Upload error — missing required channel | — |
| `state-03-summary-dialog.png` | `/telemetry` | 1440×900 | EN | Post-analysis summary dialog | yes |
| `state-04-chart-cursor.png` | `/telemetry` | 1440×900 | EN | Chart cursor hover — values, reference badge, HUD | yes |
| `state-05-chart-drag-select.png` | `/telemetry` | 1440×900 | EN | Drag-to-select in progress | yes |
| `state-06-chart-zoomed-raw.png` | `/telemetry` | 1440×900 | EN | Zoomed range — recorded samples, overview navigator, map range highlight | yes |
| `state-07-zoom-button-focus-tooltip.png` | `/telemetry` | 1440×900 | EN | Keyboard focus on a zoom button with tooltip | yes |
| `state-08-corner-tab.png` | `/telemetry` | 1440×900 | EN | Corner tab (diagnostic mode — corner facts) | yes |

Machine-readable index of the standard set: `after/index.json`.

Design decisions: `../../art-direction.md`.
