# Cross-browser regression testing

`scripts/e2e/journeys.cjs` runs the same user journeys in any Playwright engine:
upload errors, upload + summary dialog (focus, trap, Escape), keyboard chart cursor in
physical units, keyboard zoom/reset, drag-to-zoom with recorded-sample fidelity (a
single-sample brake spike must be visible), track-map keyboard navigation in sync with the
chart, ARIA tabs, dashboard after client-side navigation (and no simulated ranking),
Academy deep link, skip link, tooltip on focus, language switch, onboarding dialog,
profile create/delete confirmation, mobile navigation, and horizontal overflow at 390 px in
Russian. It exits non-zero if any check fails.

The script has no repository dependency: `playwright` is installed without saving it.

## Locally

```bash
npm ci
npm run build
npm start -- -p 3000
```

In a second terminal (once per machine for the browsers):

```bash
npm i --no-save playwright@1.63.0
npx playwright install --with-deps chromium firefox webkit
```

```bash
BROWSER=chromium BASE_URL=http://localhost:3000 npm run test:e2e
BROWSER=firefox  BASE_URL=http://localhost:3000 npm run test:e2e
BROWSER=webkit   BASE_URL=http://localhost:3000 npm run test:e2e
```

WebKit on Linux approximates Safari's engine; final Safari checks should still be made on macOS/iOS.

## CI

`.github/workflows/e2e.yml` runs unit tests, builds, starts the production server and runs the
journeys in a Chromium / Firefox / WebKit matrix on pull requests that touch the web app
(or manually via *workflow_dispatch*).

## Status at the end of Phase III

| Engine | Status |
|---|---|
| Chromium (Playwright 1.63, headless) | Run in the development environment — results in `docs/design-overhaul-report.md` |
| Firefox | **Not run.** The engine is not installed in the development environment and installing browsers there is not permitted. Run locally or via the CI workflow. |
| WebKit | **Not run**, same reason. |
