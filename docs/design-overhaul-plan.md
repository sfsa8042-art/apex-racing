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

## Phase C — Ecosystem
- [x] Academy catalog: neutral module treatment, level meter, selection/next-step accent only, ARIA filter group
- [x] Academy: real driving streak (replaced hard-coded "3 days")
- [x] Academy `?module=` deep links from telemetry findings
- [x] Lesson view header refined
- [~] Lesson stage components (`LessonStage`, `ConceptDiagram`, `StageProgress`) inherit tokens but were not individually redesigned
- [x] Download page: product presentation, availability states, requirements, steps, compatibility table
- [x] Dashboard / Sessions: data values neutral, status colours semantic
- [~] Tracks / Cars / Profile: inherit tokens and type scale; no structural redesign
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
- [x] Accessibility: axe WCAG 2.x A/AA violations 43 → 0 on audited states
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
