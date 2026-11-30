# APEX Racing — Release readiness (design overhaul, Phases I–IV)

| | |
|---|---|
| Branch | `claude/apex-racing-design-overhaul-3kyyma` |
| Release-candidate commit | the Phase IV documentation commit that updates this file (the last product change is `632c48f`). The Phase IV bundle records the exact hash. Previous candidate: `e7e2909` (Phase III). |
| Base | `2fd603a` (state before the overhaul) — Phases I–III (22 commits) + Phase IV art direction (11 product/test commits + 2 documentation commits) |
| Remote | **Not pushed** — GitHub returns HTTP 403 for this repository from the development session (see §9) |
| Deployment | None performed. Not deployed to any environment. |

**Recommendation:** suitable for **independent staging review**. Not yet recommended for production release until the items in §7 ("Potential release blockers") are confirmed or cleared with real telemetry and non-Chromium browsers.

---

## 1. Confirmed results

### Phase IV (verified on `87e3fd2`; production build and the 43 browser journeys re-run on `632c48f`, a label-position fix, 2026-11-30)

Same environment as below (Linux, Node 22.23.5, Chromium via Playwright 1.63, headless). Clean `.next`, production build.

| Check | Result |
|---|---|
| `npm run build` | Pass. First-load JS +4–5 kB per route vs `e7e2909` (new EN/RU copy in the shared catalog), `/dashboard` +7 kB; shared chunks unchanged (87.2 kB) |
| `npx tsc --noEmit` | Pass |
| `npx next lint` | 0 errors · the same 5 pre-existing warnings |
| `npm run test:i18n` | Pass — 2,261 catalog entries |
| `npm run test:charts` | Pass — 9 cases, analyser output unchanged |
| `node scripts/test-upload-lifecycle.cjs` | Pass |
| `npm run test:e2e` (Chromium) | **43/43** — the 36 earlier checks + panel resizing, collapsible rail (width, named links, persistence), progression gate, hero credit, credits page |
| axe-core 4.10, WCAG 2.x A/AA | **0 violations / 74 states** (10 routes incl. `/credits`; dialogs; zoomed chart; keyboard map; lap comparison; dashboard progression; collapsed rail; EN/RU; 1440 and 390 px). One regression found during the run (metric bar became a scrollable region) was fixed in `87e3fd2` and re-tested. |
| Responsive sweep | 110 states (7 EN viewports, 3 RU; 10 routes + sample workspace): 0 horizontal overflow, 0 console errors |
| Analytical code | byte-identical to `2fd603a` (`lib/telemetry/{analyzer,parser,delta,diagnostics,segments,heatmap,reference,trackpath}`, `lib/patterns`, `types/`, `app/api/`) |
| Desktop frontend build | Pass |
| Lab performance vs `e7e2909` | See `docs/art-direction.md` §5 |

### Phases I–III (verified on `6b91770`, 2026-11-30)

All results below were produced in the development container (Linux, Node 22.23.5, npm 10.9.9, Chromium via Playwright 1.63, headless). Nothing in this section is extrapolated.

| Check | Command | Result |
|---|---|---|
| Production build | `npm run build` (from a clean `.next`) | Pass |
| Type check | `npx tsc --noEmit` | Pass |
| Lint | `npx next lint` | 0 errors · 5 warnings, all in files that predate the overhaul (`components/charts/LiveTrackMap.tsx` ×1 `copy` dependency, `components/charts/TrackHeatmap.tsx` ×3, `components/charts/TrackRenderer.tsx` ×1) |
| Localisation | `npm run test:i18n` | Pass — 2,204 catalog entries, 29 lessons, diagnostics, locale negotiation |
| Chart fidelity | `npm run test:charts` | Pass — 9 cases (spikes, throttle changes, multiple extrema, ordering, zoomed fidelity, reference alignment, units, cursor interpolation, analyser output unchanged) |
| Upload lifecycle | `node scripts/test-upload-lifecycle.cjs` | Pass |
| Browser journeys (Chromium) | `BROWSER=chromium BASE_URL=… npm run test:e2e` | **36/36** |
| Desktop frontend build (shared i18n compatibility) | `cd desktop && npm ci && npm run build` | Pass (TypeScript + Vite). The native Tauri installer was **not** built. |

Confirmed during Phase III on the same code (product files unchanged since):

| Check | Result |
|---|---|
| axe-core 4.10, WCAG 2.0/2.1/2.2 A + AA rules | 0 violations across 60 states (9 routes, dialogs, zoomed chart, keyboard map; EN/RU; 1440 and 390 px) |
| Responsive sweep | 110 captures (7 viewports EN, 3 RU, 10 routes/states): 0 horizontal overflow, 0 console errors |
| Lab performance (4× CPU, 10 Mbps, median of 5, interleaved with baseline builds) | Sample-lap longest task 131 ms (baseline 201); 9,000-row lap longest task 189 ms (baseline 454); LCP within noise of baseline; CLS 0 |
| Analytical code | `lib/telemetry/{analyzer,parser,delta,diagnostics,segments,heatmap,reference,trackpath}`, `lib/patterns`, `types/`, `app/api/` are byte-identical to `2fd603a`. One defect fix outside them: `lib/coach/voice.ts` no longer sorts the analyser's sector array in place (values unchanged; order of display corrected). |

## 2. Unverified assumptions (not tested — treat as open)

| Assumption | Why unverified | How to verify |
|---|---|---|
| Layout and interactions work in Firefox and Safari/WebKit | Engines not installed in the development environment; installation not permitted | §5 |
| Screen readers announce the product correctly | No screen-reader software available | `docs/testing/screen-reader-checklist.md` |
| Real telemetry from iRacing, ACC and rFactor 2 imports and renders correctly | Only synthetic fixtures and the built-in sample were used | `docs/testing/real-telemetry-validation.md` |
| Lab performance reflects users' experience | Single machine, CPU-throttled lab runs; no field (RUM) data | Collect Web Vitals in staging |
| Desktop download flow works with a published release | GitHub Releases unreachable from the environment; only "no release / fetch failed" states seen | Publish a pre-release and walk `/download` |
| Community-reference flow works on the staging host's storage | Only exercised against the container's `/tmp/apex-uploads` | Upload two laps of a recognised track on staging |
| Native desktop installer builds and runs | Requires Rust/Tauri toolchain and Windows | `cd desktop && npm run tauri:build` on Windows |

## 3. Environment requirements

- **Node.js** 20 LTS or newer (verified with 22.23.5; CI workflow uses 20), npm 10.
- **Environment variables** (see `.env.example`): `NEXT_PUBLIC_GITHUB_REPO` (download links), `NEXT_PUBLIC_APP_URL`; optional `GITHUB_TOKEN` (release lookup rate limit), `APEX_STORAGE_PATH` (uploads and community references; default `/tmp/apex-uploads` — use persistent storage on staging).
- **Profiling only:** `APEX_SOURCEMAPS=1` emits browser source maps at build time (off by default; do not enable for production).
- No new runtime dependencies were added by the overhaul (`next`, `react`, `react-dom`, `lucide-react`, `clsx`).

## 4. Build and test instructions

```bash
git checkout claude/apex-racing-design-overhaul-3kyyma
npm ci
npm run build
npm start -- -p 3000
```

```bash
npx tsc --noEmit
npx next lint
npm run test:i18n
npm run test:charts
node scripts/test-upload-lifecycle.cjs
```

Browser journeys (needs the server from above running; installs Playwright without saving it):

```bash
npm i --no-save playwright@1.63.0
npx playwright install --with-deps chromium
BROWSER=chromium BASE_URL=http://localhost:3000 npm run test:e2e
```

Desktop frontend:

```bash
cd desktop && npm ci && npm run build
```

## 5. Cross-browser validation procedure

1. Install the other engines: `npx playwright install --with-deps firefox webkit`.
2. Run `BROWSER=firefox …` and `BROWSER=webkit … npm run test:e2e`; all 36 checks must pass.
3. Or run the GitHub Actions workflow `.github/workflows/e2e.yml` (matrix: chromium, firefox, webkit) via *workflow_dispatch* once the branch is pushed.
4. Manual pass on real Safari (macOS + iOS) and Firefox: landing, upload → analysis, drag-zoom on the chart, Ctrl/⌘ + scroll, track-map keyboard navigation, mobile navigation, Russian layout. WebKit on Linux approximates but does not replace Safari.
5. Record results in `docs/release-readiness.md` §1 with browser versions.

Details: `docs/testing/cross-browser.md`.

## 6. Known limitations (accepted for review)

- Official-outline track maps (recognised circuits) show no reference line or time-delta ribbon; the ribbon appears on telemetry-derived and schematic maps. Pre-existing.
- Map speed colours are quantised to 32 steps for rendering; legends and readouts are exact.
- In aggregated (zoomed-out) chart views the sequence between the four kept samples of a dense pixel column is not drawn; zooming in shows every recorded sample.
- Mobile analysis workspace remains long; the metric bar is dense on narrow screens.
- Some components still use inline utility markup rather than shared primitives; a few Academy lesson stage variants (quiz, drills) were not individually reviewed.
- Design score (self-assessed): 93/100 at Phase III — see `docs/design-overhaul-report.md` §0.4. An independent screenshot review of `e7e2909` scored 81/100. Phase IV deliberately assigns **no** new score; see `docs/art-direction.md` §3 for an assessment by criterion.
- Phase IV: between 1024 and ~1400 px with the sidebar expanded, the workspace metric bar wraps to two rows (by design — nothing is hidden). The Academy roadmap scrolls horizontally on phones.

## 7. Potential release blockers (to confirm before production)

| # | Item | Status | Owner action |
|---|---|---|---|
| B1 | **Cross-browser behaviour unverified** (Firefox, Safari/WebKit). | Open | Run §5. |
| B2 | **Real telemetry unverified** for all supported simulators. | **Outstanding validation limitation** (accepted for release only by explicit owner decision) | Only the built-in sample lap and synthetic fixtures have been used. Nothing in this release claims real-world validation. Run `docs/testing/real-telemetry-validation.md`. |
| B3 | ~~iRacing `.ibt` from APEX Desktop unreadable in the web app.~~ | **Resolved by removing the unsupported claim** (`3d63841`) | Genuine `.ibt` decoding was **not** implemented: it could not be validated without real iRacing files. Instead the web app refuses any format other than CSV/TXT/JSON/MoTeC `.ld` before parsing, with a specific message (`.ibt` → "export the lap to CSV"); `/download` and the Desktop folder hint list iRacing as CSV export; the Desktop watcher no longer picks up `.ibt`/`.motec` (effective in the next Desktop build; the upload API already rejected them with 415). Covered by an e2e check. |
| B4 | Screen-reader experience unverified. | **Outstanding validation limitation** | axe-core automated checks pass (0 violations), which is **not** screen-reader verification. No NVDA/VoiceOver/TalkBack session has been run. Use `docs/testing/screen-reader-checklist.md`. |
| B5 | ~~Hero photograph attribution not shown on the site.~~ | **Resolved in Phase IV** (`82fb875`, `501005f`) | The hero shows "Photo: Osajus Photography · CC BY 2.0 · cropped, graded darker at the edges" with links to the source and licence; `/credits` lists all 26 photographs with photographer, source, licence and changes. Owner may still want legal review of the wording. |

None of these was introduced by the design overhaul: B1/B2/B4 are verification gaps, B3 is a suspected pre-existing functional gap, B5 (resolved) was a pre-existing licence-compliance gap.

## 8. Outstanding non-blocking issues

- 5 pre-existing lint warnings (hook dependency arrays) listed in §1.
- `lib/academy/content.ts.bak` is committed in the repository (pre-existing).
- `lib/ranking/system.ts` still contains the simulated-ranking computation; it is no longer displayed anywhere.
- Translation catalogs (~82 kB gzipped) still ship to every route; Academy lesson text is split out.
- Draw the reference line / delta ribbon on official-outline maps (enhancement).

## 8a. Rollback

See [`release/rollback.md`](release/rollback.md): production is served by Vercel from `main`; Instant Rollback to the `2fd603a` deployment, or `git revert -m 1 <merge>` on `main`.

## 9. Pushing the branch once GitHub permissions are restored

1. Reconnect GitHub at <https://claude.ai/connect-github> and install the Claude GitHub App on `sfsa8042-art/apex-racing` (or ask a repository owner).
2. From the repository (or from the bundle — see `docs/release-readiness.md` and the handover notes):

```bash
git push -u origin claude/apex-racing-design-overhaul-3kyyma
```

If the original working copy is gone, restore from the bundle first:

```bash
git clone apex-racing-overhaul.bundle apex-racing-overhaul
cd apex-racing-overhaul
git remote set-url origin https://github.com/sfsa8042-art/apex-racing.git
git push -u origin claude/apex-racing-design-overhaul-3kyyma
```

Do not force-push; the remote branch does not exist yet or only contains earlier work.
