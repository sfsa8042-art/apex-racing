# APEX Racing — Independent visual review package

Captured on 2026-11-30 from a local **production build** of branch `claude/apex-racing-design-overhaul-3kyyma` (Phase III) with Chromium (Playwright 1.63, headless), device scale factor 1. Screens are full resolution PNG at the stated viewport; "full page" captures include the whole scroll height.

## How to read this package

- `screens/` — every required route in **English and Russian**, **desktop (1440×900) and mobile (390×844)**. File name: `<lang>-<viewport>-<nn>-<route>.png`.
- `states/` — key interactive states captured separately (EN, 1440×900).
- `comparisons/` — the same route and viewport across **Baseline (2fd603a) → Phase I → Phase II → Phase III**, top 900 px (desktop) or first screen (mobile), at 50 % (desktop) / 100 % (mobile) scale.

## Data used in the captures (honesty notes)

- **Built-in sample lap** — the demo telemetry that ships with APEX (101 rows, 10 Hz, synthetic). Always labelled "Sample data" in the product.
- **`spike_lap.csv`** — synthetic 9,000-row, 100 Hz test fixture with one single-sample 85 % brake spike and throttle lift at 1.94 km; its name matches no circuit, so the workspace runs in diagnostic mode and shows "Unknown track · schematic outline".
- **`monza_pb_a.csv` / `monza_pb_b.csv`** — synthetic 50 Hz laps generated from a speed-profile model and named for Monza so the track is recognised; lap B brakes earlier and carries 12 km/h less into turns 1 and 5. Lap A becomes the local reference; screens 05–07 compare lap B against it. These are **not** real driving data.
- Saved uploads (Sessions) and GitHub releases (Download) are empty/unreachable in this environment, so those pages show their empty / "no build published" states.
- Dashboard captures contain only the local history created during the capture run.

## Screens

| File | Route | Viewport | Lang | State |
|---|---|---|---|---|
| [`en-desktop-01-landing.png`](screens/en-desktop-01-landing.png) | `/` | 1440×900 | EN | Full page |
| [`en-desktop-02-telemetry-upload.png`](screens/en-desktop-02-telemetry-upload.png) | `/telemetry` | 1440×900 | EN | Upload (idle) |
| [`en-desktop-03-workspace-sample.png`](screens/en-desktop-03-workspace-sample.png) | `/telemetry` | 1440×900 | EN | Workspace — built-in sample lap (diagnostic mode) |
| [`en-desktop-04-workspace-hires.png`](screens/en-desktop-04-workspace-hires.png) | `/telemetry` | 1440×900 | EN | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) |
| [`en-desktop-05-lap-comparison.png`](screens/en-desktop-05-lap-comparison.png) | `/telemetry` | 1440×900 | EN | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) |
| [`en-desktop-06-findings-insights.png`](screens/en-desktop-06-findings-insights.png) | `/telemetry` | 1440×900 | EN | Comparison — Insights tab, first finding expanded |
| [`en-desktop-07-track-map-keyboard.png`](screens/en-desktop-07-track-map-keyboard.png) | `/telemetry` | 1440×900 | EN | Track map focused, keyboard on second corner (cursor synced to charts) |
| [`en-desktop-08-dashboard.png`](screens/en-desktop-08-dashboard.png) | `/dashboard` | 1440×900 | EN | With local history |
| [`en-desktop-09-sessions.png`](screens/en-desktop-09-sessions.png) | `/sessions` | 1440×900 | EN | No saved uploads (server store empty) |
| [`en-desktop-10-tracks.png`](screens/en-desktop-10-tracks.png) | `/tracks` | 1440×900 | EN | Default selection |
| [`en-desktop-11-cars.png`](screens/en-desktop-11-cars.png) | `/cars` | 1440×900 | EN | Default selection |
| [`en-desktop-13-academy.png`](screens/en-desktop-13-academy.png) | `/academy` | 1440×900 | EN | Catalog + first module |
| [`en-desktop-15-download.png`](screens/en-desktop-15-download.png) | `/download` | 1440×900 | EN | No release published / unreachable |
| [`en-desktop-12-profile.png`](screens/en-desktop-12-profile.png) | `/profile` | 1440×900 | EN | No profile yet (onboarding previously dismissed) |
| [`en-desktop-14-academy-lesson.png`](screens/en-desktop-14-academy-lesson.png) | `/academy` | 1440×900 | EN | Lesson view — concept stage |
| [`en-mobile-01-landing.png`](screens/en-mobile-01-landing.png) | `/` | 390×844 | EN | Full page |
| [`en-mobile-02-telemetry-upload.png`](screens/en-mobile-02-telemetry-upload.png) | `/telemetry` | 390×844 | EN | Upload (idle) |
| [`en-mobile-03-workspace-sample.png`](screens/en-mobile-03-workspace-sample.png) | `/telemetry` | 390×844 | EN | Workspace — built-in sample lap (diagnostic mode) |
| [`en-mobile-03b-workspace-sample-map.png`](screens/en-mobile-03b-workspace-sample-map.png) | `/telemetry` | 390×844 | EN | Workspace — sample, mobile view: Track map |
| [`en-mobile-03c-workspace-sample-analysis.png`](screens/en-mobile-03c-workspace-sample-analysis.png) | `/telemetry` | 390×844 | EN | Workspace — sample, mobile view: Analysis |
| [`en-mobile-04-workspace-hires.png`](screens/en-mobile-04-workspace-hires.png) | `/telemetry` | 390×844 | EN | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) |
| [`en-mobile-05-lap-comparison.png`](screens/en-mobile-05-lap-comparison.png) | `/telemetry` | 390×844 | EN | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) |
| [`en-mobile-08-dashboard.png`](screens/en-mobile-08-dashboard.png) | `/dashboard` | 390×844 | EN | With local history |
| [`en-mobile-09-sessions.png`](screens/en-mobile-09-sessions.png) | `/sessions` | 390×844 | EN | No saved uploads (server store empty) |
| [`en-mobile-10-tracks.png`](screens/en-mobile-10-tracks.png) | `/tracks` | 390×844 | EN | Default selection |
| [`en-mobile-11-cars.png`](screens/en-mobile-11-cars.png) | `/cars` | 390×844 | EN | Default selection |
| [`en-mobile-13-academy.png`](screens/en-mobile-13-academy.png) | `/academy` | 390×844 | EN | Catalog + first module |
| [`en-mobile-15-download.png`](screens/en-mobile-15-download.png) | `/download` | 390×844 | EN | No release published / unreachable |
| [`en-mobile-12-profile.png`](screens/en-mobile-12-profile.png) | `/profile` | 390×844 | EN | No profile yet (onboarding previously dismissed) |
| [`en-mobile-14-academy-lesson.png`](screens/en-mobile-14-academy-lesson.png) | `/academy` | 390×844 | EN | Lesson view — concept stage |
| [`en-mobile-16-mobile-navigation.png`](screens/en-mobile-16-mobile-navigation.png) | `/dashboard` | 390×844 | EN | Mobile navigation open |
| [`ru-desktop-01-landing.png`](screens/ru-desktop-01-landing.png) | `/` | 1440×900 | RU | Full page |
| [`ru-desktop-02-telemetry-upload.png`](screens/ru-desktop-02-telemetry-upload.png) | `/telemetry` | 1440×900 | RU | Upload (idle) |
| [`ru-desktop-03-workspace-sample.png`](screens/ru-desktop-03-workspace-sample.png) | `/telemetry` | 1440×900 | RU | Workspace — built-in sample lap (diagnostic mode) |
| [`ru-desktop-04-workspace-hires.png`](screens/ru-desktop-04-workspace-hires.png) | `/telemetry` | 1440×900 | RU | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) |
| [`ru-desktop-05-lap-comparison.png`](screens/ru-desktop-05-lap-comparison.png) | `/telemetry` | 1440×900 | RU | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) |
| [`ru-desktop-06-findings-insights.png`](screens/ru-desktop-06-findings-insights.png) | `/telemetry` | 1440×900 | RU | Comparison — Insights tab, first finding expanded |
| [`ru-desktop-07-track-map-keyboard.png`](screens/ru-desktop-07-track-map-keyboard.png) | `/telemetry` | 1440×900 | RU | Track map focused, keyboard on second corner (cursor synced to charts) |
| [`ru-desktop-08-dashboard.png`](screens/ru-desktop-08-dashboard.png) | `/dashboard` | 1440×900 | RU | With local history |
| [`ru-desktop-09-sessions.png`](screens/ru-desktop-09-sessions.png) | `/sessions` | 1440×900 | RU | No saved uploads (server store empty) |
| [`ru-desktop-10-tracks.png`](screens/ru-desktop-10-tracks.png) | `/tracks` | 1440×900 | RU | Default selection |
| [`ru-desktop-11-cars.png`](screens/ru-desktop-11-cars.png) | `/cars` | 1440×900 | RU | Default selection |
| [`ru-desktop-13-academy.png`](screens/ru-desktop-13-academy.png) | `/academy` | 1440×900 | RU | Catalog + first module |
| [`ru-desktop-15-download.png`](screens/ru-desktop-15-download.png) | `/download` | 1440×900 | RU | No release published / unreachable |
| [`ru-desktop-12-profile.png`](screens/ru-desktop-12-profile.png) | `/profile` | 1440×900 | RU | No profile yet (onboarding previously dismissed) |
| [`ru-desktop-14-academy-lesson.png`](screens/ru-desktop-14-academy-lesson.png) | `/academy` | 1440×900 | RU | Lesson view — concept stage |
| [`ru-mobile-01-landing.png`](screens/ru-mobile-01-landing.png) | `/` | 390×844 | RU | Full page |
| [`ru-mobile-02-telemetry-upload.png`](screens/ru-mobile-02-telemetry-upload.png) | `/telemetry` | 390×844 | RU | Upload (idle) |
| [`ru-mobile-03-workspace-sample.png`](screens/ru-mobile-03-workspace-sample.png) | `/telemetry` | 390×844 | RU | Workspace — built-in sample lap (diagnostic mode) |
| [`ru-mobile-03b-workspace-sample-map.png`](screens/ru-mobile-03b-workspace-sample-map.png) | `/telemetry` | 390×844 | RU | Workspace — sample, mobile view: Track map |
| [`ru-mobile-03c-workspace-sample-analysis.png`](screens/ru-mobile-03c-workspace-sample-analysis.png) | `/telemetry` | 390×844 | RU | Workspace — sample, mobile view: Analysis |
| [`ru-mobile-04-workspace-hires.png`](screens/ru-mobile-04-workspace-hires.png) | `/telemetry` | 390×844 | RU | Workspace — 9,000-row 100 Hz lap (synthetic test fixture, unknown track) |
| [`ru-mobile-05-lap-comparison.png`](screens/ru-mobile-05-lap-comparison.png) | `/telemetry` | 390×844 | RU | Lap comparison — lap B vs reference lap A (synthetic 50 Hz fixtures named for Monza) |
| [`ru-mobile-08-dashboard.png`](screens/ru-mobile-08-dashboard.png) | `/dashboard` | 390×844 | RU | With local history |
| [`ru-mobile-09-sessions.png`](screens/ru-mobile-09-sessions.png) | `/sessions` | 390×844 | RU | No saved uploads (server store empty) |
| [`ru-mobile-10-tracks.png`](screens/ru-mobile-10-tracks.png) | `/tracks` | 390×844 | RU | Default selection |
| [`ru-mobile-11-cars.png`](screens/ru-mobile-11-cars.png) | `/cars` | 390×844 | RU | Default selection |
| [`ru-mobile-13-academy.png`](screens/ru-mobile-13-academy.png) | `/academy` | 390×844 | RU | Catalog + first module |
| [`ru-mobile-15-download.png`](screens/ru-mobile-15-download.png) | `/download` | 390×844 | RU | No release published / unreachable |
| [`ru-mobile-12-profile.png`](screens/ru-mobile-12-profile.png) | `/profile` | 390×844 | RU | No profile yet (onboarding previously dismissed) |
| [`ru-mobile-14-academy-lesson.png`](screens/ru-mobile-14-academy-lesson.png) | `/academy` | 390×844 | RU | Lesson view — concept stage |
| [`ru-mobile-16-mobile-navigation.png`](screens/ru-mobile-16-mobile-navigation.png) | `/dashboard` | 390×844 | RU | Mobile navigation open |

## Interactive states

| File | Route | Viewport | Lang | State |
|---|---|---|---|---|
| [`state-01-onboarding-dialog.png`](states/state-01-onboarding-dialog.png) | `/profile` | 1440×900 | EN | First visit — onboarding dialog |
| [`state-02-upload-error.png`](states/state-02-upload-error.png) | `/telemetry` | 1440×900 | EN | Upload error — missing required channel |
| [`state-03-summary-dialog.png`](states/state-03-summary-dialog.png) | `/telemetry` | 1440×900 | EN | Post-analysis summary dialog |
| [`state-04-chart-cursor.png`](states/state-04-chart-cursor.png) | `/telemetry` | 1440×900 | EN | Chart cursor hover — values, reference badge, HUD |
| [`state-05-chart-drag-select.png`](states/state-05-chart-drag-select.png) | `/telemetry` | 1440×900 | EN | Drag-to-select in progress |
| [`state-06-chart-zoomed-raw.png`](states/state-06-chart-zoomed-raw.png) | `/telemetry` | 1440×900 | EN | Zoomed range — recorded samples, overview navigator, map range highlight |
| [`state-07-zoom-button-focus-tooltip.png`](states/state-07-zoom-button-focus-tooltip.png) | `/telemetry` | 1440×900 | EN | Keyboard focus on a zoom button with tooltip |
| [`state-08-corner-tab.png`](states/state-08-corner-tab.png) | `/telemetry` | 1440×900 | EN | Corner tab (diagnostic mode — corner facts) |

## Phase comparisons

| File | Route | Viewport / lang |
|---|---|---|
| [`en_1440x900_home.png`](comparisons/en_1440x900_home.png) | `/` | 1440×900 · EN |
| [`en_1440x900_telemetry.png`](comparisons/en_1440x900_telemetry.png) | `/telemetry` | 1440×900 · EN |
| [`en_1440x900_telemetry-sample.png`](comparisons/en_1440x900_telemetry-sample.png) | `/telemetry (sample loaded)` | 1440×900 · EN |
| [`en_1440x900_dashboard.png`](comparisons/en_1440x900_dashboard.png) | `/dashboard` | 1440×900 · EN |
| [`en_1440x900_academy.png`](comparisons/en_1440x900_academy.png) | `/academy` | 1440×900 · EN |
| [`en_1440x900_download.png`](comparisons/en_1440x900_download.png) | `/download` | 1440×900 · EN |
| [`en_1440x900_sessions.png`](comparisons/en_1440x900_sessions.png) | `/sessions` | 1440×900 · EN |
| [`en_1440x900_tracks.png`](comparisons/en_1440x900_tracks.png) | `/tracks` | 1440×900 · EN |
| [`en_390x844_telemetry-sample.png`](comparisons/en_390x844_telemetry-sample.png) | `/telemetry (sample loaded)` | 390×844 · EN |
| [`ru_390x844_home.png`](comparisons/ru_390x844_home.png) | `/` | 390×844 · RU |
| [`ru_390x844_dashboard.png`](comparisons/ru_390x844_dashboard.png) | `/dashboard` | 390×844 · RU |

## Suggested review focus

1. **Telemetry workspace** — `screens/*-05-lap-comparison.png`, `states/state-04…06`: chart hierarchy, recorded-sample fidelity when zoomed, delta encoding (sign + position + colour), metric bar.
2. **Track map** — perceptual speed scale with numeric legend, keyboard position text (`*-07-track-map-keyboard.png`).
3. **Russian layouts** — `ru-mobile-*` for wrapping and density.
4. **Secondary pages** — shared page structure (Dashboard, Sessions, Tracks, Cars, Profile).
5. **Landing** — hero signature trace from the sample lap, chapter system, product showcase.

Not covered here: Firefox / Safari rendering (not available in the capture environment — see `docs/testing/cross-browser.md`), screen-reader output (see `docs/testing/screen-reader-checklist.md`).
