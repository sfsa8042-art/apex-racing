# Rollback procedure — APEX design overhaul release

## How production is served

| | |
|---|---|
| Production domain | `www.apex-racing.online` — served by **Vercel** (`server: Vercel`, `x-vercel-id` headers) |
| Vercel project | `sfsa8042-arts-projects/apex-racing` |
| Deploy trigger | Vercel Git integration: every push to `main` creates a **Production** deployment (GitHub deployments by `vercel[bot]`) |
| Last production deployment before this release | commit `2fd603a` (2026-10-05), deployment URL `apex-racing-clrxn2qs9-sfsa8042-arts-projects.vercel.app` |
| Netlify (`strong-smakager-b7afff`) | builds **previews only** for pull requests; it does not serve the production domain |

The release introduces **no** new environment variables, no database or storage migrations and no new runtime dependencies, so a rollback needs no data or configuration changes. Browser-side data (local history, profile, Academy progress) uses the same `localStorage` keys as before; Phase IV added only two per-viewer preferences (`apex_sidebar_collapsed`, `apex_panel_w`), which older code ignores.

## Option A — instant rollback in Vercel (fastest, no Git change)

1. Vercel dashboard → project **apex-racing** → **Deployments**.
2. Open the previous production deployment (commit `2fd603a`, `apex-racing-clrxn2qs9…`).
3. **⋯ → Instant Rollback** (or **Promote to Production**).
4. Verify: `curl -sI https://www.apex-racing.online/ | grep -i x-vercel-id` and confirm the page no longer shows the hero photo credit line ("Photo: Osajus Photography").

`main` still contains the release afterwards; the next push to `main` will deploy it again unless Option B is also applied.

## Option B — revert on `main` (durable)

The release is merged as a single merge commit `<MERGE_SHA>` (recorded in the release notes / PR #1).

```bash
git fetch origin main
git checkout main
git pull --ff-only origin main
git revert -m 1 <MERGE_SHA>
git push origin main
```

Vercel deploys the revert automatically. If the PR was merged as a fast-forward instead of a merge commit, revert the range: `git revert --no-edit 2fd603a..<LAST_RELEASE_SHA>` (one revert commit per release commit), then push.

## Verification after a rollback

- `/`, `/telemetry` (load the sample lap), `/academy`, `/dashboard`, `/tracks`, `/cars`, `/download` return 200 and render in EN and RU.
- No console errors on the landing page and the telemetry workspace.
- `/credits` returns 404 again (the page did not exist before the release) — expected.

## Partial rollback of the `.ibt` change only (B3)

If only the format guard needs reverting, revert commit `3d63841` (web guard, `/download` copy, Desktop watcher list, info endpoint JSON). Note that the APEX Desktop watcher change takes effect only in a newly built Desktop release; the web change takes effect on deploy.
