/*
 * Browser regression journeys for APEX (dependency-free: uses an installed `playwright`).
 *
 *   BROWSER=chromium|firefox|webkit  BASE_URL=http://localhost:3000  node scripts/e2e/journeys.cjs
 *
 * Run against a production build (`npm run build && npm start`). Each check prints PASS/FAIL;
 * the process exits non-zero if any check fails. See docs/testing/cross-browser.md.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

let pw;
try { pw = require('playwright'); } catch {
  console.error('Missing `playwright`. Install it without saving: npm i --no-save playwright@1.63.0 && npx playwright install --with-deps');
  process.exit(2);
}
const BROWSER = process.env.BROWSER || 'chromium';
const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} [${BROWSER}] ${name}${detail ? ' — ' + detail : ''}`); };

// Synthetic 100 Hz lap with a single-sample brake spike (unknown track name on purpose).
function fixture(dir) {
  const rows = ['time,speed,throttle,brake,gear,lap_dist']; let d = 0;
  for (let i = 0; i < 9000; i++) {
    const sp = 160 + 90 * Math.sin(i / 700); if (i) d += sp / 3.6 / 100;
    rows.push([(i / 100).toFixed(2), sp.toFixed(2), i === 4321 ? 0 : 100, i === 4321 ? 85 : 0, 4, d.toFixed(2)].join(','));
  }
  const f = path.join(dir, 'spike_lap.csv'); fs.writeFileSync(f, rows.join('\n'));
  const bad = path.join(dir, 'bad_columns.csv'); fs.writeFileSync(bad, 'foo,bar\n1,2\n3,4\n');
  const json = path.join(dir, 'broken.json'); fs.writeFileSync(json, '{not json');
  // Binary stand-in for an iRacing .ibt (format not supported): must be refused, not mis-parsed.
  const ibt = path.join(dir, 'session.ibt'); fs.writeFileSync(ibt, Buffer.from([2, 0, 0, 0, 0x89, 0x50, 0, 1, 0xff, 0xfe, 0, 0]));
  return { lap: f, bad, json, ibt };
}

async function context(browser, lang = 'en', vp = { width: 1440, height: 900 }, onboarded = true) {
  const ctx = await browser.newContext({ viewport: vp });
  await ctx.addCookies([{ name: 'apex_lang', value: lang, url: BASE }]);
  await ctx.addInitScript(([l, o]) => {
    try { localStorage.setItem('apex_lang', l); localStorage.setItem('apex_language_chosen', 'true'); if (o) localStorage.setItem('apex_onboarded_v3', '1'); } catch {}
  }, [lang, onboarded]);
  return ctx;
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'apex-e2e-'));
  const fx = fixture(tmp);
  const browser = await pw[BROWSER].launch();
  const errors = [];
  try {
    const ctx = await context(browser);
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(String(e)));

    // ── Upload errors ──────────────────────────────────────────────────────
    await p.goto(BASE + '/telemetry', { waitUntil: 'networkidle' });
    await p.setInputFiles('#telemetry-file-input', fx.bad); await p.waitForTimeout(800);
    check('missing-channel error explains required channels', /required channel/i.test(await p.locator('div[role=alert].rounded-xl').innerText().catch(() => '')));
    await p.setInputFiles('#telemetry-file-input', fx.json); await p.waitForTimeout(800);
    check('invalid JSON error is specific', /JSON is not valid/i.test(await p.locator('div[role=alert].rounded-xl').innerText().catch(() => '')));
    await p.setInputFiles('#telemetry-file-input', fx.ibt); await p.waitForTimeout(500);
    const ibtMsg = await p.locator('div[role=alert].rounded-xl').innerText().catch(() => '');
    check('iRacing .ibt is refused with export-to-CSV guidance', /\.ibt files are not supported yet/.test(ibtMsg) && /CSV/.test(ibtMsg), ibtMsg.slice(0, 90));

    // ── Upload + summary dialog ────────────────────────────────────────────
    await p.setInputFiles('#telemetry-file-input', fx.lap);
    await p.waitForSelector('[role=dialog]', { timeout: 60000 });
    check('summary dialog has dialog semantics', (await p.locator('[role=dialog]').getAttribute('aria-modal')) === 'true');
    check('initial focus on primary action', (await p.evaluate(() => document.activeElement?.getAttribute('data-testid'))) === 'wow-dismiss');
    for (let i = 0; i < 12; i++) await p.keyboard.press('Tab');
    check('focus trapped in dialog', await p.evaluate(() => !!document.activeElement?.closest('[role=dialog]')));
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    check('Escape closes dialog', (await p.locator('[role=dialog]').count()) === 0);
    check('user lap not flagged as sample', (await p.locator('text=Sample data').count()) === 0);

    // ── Chart: keyboard cursor, units, zoom ────────────────────────────────
    const chart = p.locator('svg[role=img][tabindex="0"]').first();
    await chart.focus(); await p.keyboard.press('Home');
    for (let i = 0; i < 10; i++) await p.keyboard.press('ArrowRight');
    // The readout updates on the next animation frame: wait for it (up to 3 s) instead of a fixed delay.
    const readout = chart.locator('xpath=following-sibling::p[@aria-live="polite"][1]');
    await p.waitForFunction(el => /Speed \d+ km\/h/.test(el.textContent || ''), await readout.elementHandle(), { timeout: 3000 }).catch(() => {});
    const live = await readout.innerText();
    check('keyboard cursor announces values in physical units', /Speed \d+ km\/h/.test(live), live.slice(0, 80));
    await p.keyboard.press('+'); await p.keyboard.press('+'); await p.keyboard.press('+'); await p.waitForTimeout(300);
    check('keyboard zoom narrows the range', await p.locator('button:has-text("Show full lap")').count() === 1);
    await p.keyboard.press('0'); await p.waitForTimeout(300);
    check('0 resets to full lap', await p.locator('button:has-text("Show full lap")').count() === 0);

    // Drag-select a narrow range around the spike → recorded samples drawn.
    const bb = await chart.boundingBox();
    const x0 = bb.x + 44 + (bb.width - 56) * 0.47, x1 = bb.x + 44 + (bb.width - 56) * 0.50;
    await p.mouse.move(x0, bb.y + 60); await p.mouse.down();
    await p.mouse.move((x0 + x1) / 2, bb.y + 60, { steps: 5 }); await p.mouse.move(x1, bb.y + 60, { steps: 5 }); await p.mouse.up();
    await p.waitForTimeout(400);
    check('drag selection zooms into a range', await p.locator('button:has-text("Show full lap")').count() === 1);
    const brakeExtent = await p.evaluate(() => {
      const svg = document.querySelector('svg[role=img][tabindex="0"]');
      const label = [...svg.querySelectorAll('text')].find(t => t.textContent.startsWith('Brake'));
      const pathEl = [...label.closest('g').querySelectorAll('path')].find(el => el.getAttribute('stroke') === '#f87171');
      const ys = pathEl.getAttribute('d').split(/[MLHV]/).filter(Boolean).map(s => +s.trim().split(' ').at(-1)).filter(Number.isFinite);
      return Math.max(...ys) - Math.min(...ys);
    });
    check('single-sample brake spike visible in zoomed chart', brakeExtent > 20, `${brakeExtent.toFixed(1)} px`);
    check('zoomed view reports recorded samples', await p.locator('text=Recorded samples').count() >= 1);
    await p.locator('button:has-text("Show full lap")').click();

    // ── Track map keyboard model, synced with the chart cursor ─────────────
    const map = p.locator('[role=group][aria-describedby]').first();
    await map.focus(); await p.keyboard.press('ArrowRight'); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(250);
    const mapStatus = await p.locator('[id$=-status]').first().innerText();
    const chartLive = await p.locator('p.sr-only[aria-live=polite]').first().innerText();
    const mSpeed = mapStatus.match(/(\d+) km\/h/)?.[1], cSpeed = chartLive.match(/Speed (\d+) km\/h/)?.[1];
    check('map keyboard moves the shared cursor; map and chart agree', !!mSpeed && mSpeed === cSpeed, `${mSpeed} vs ${cSpeed}`);
    check('unrecognised track never shows another circuit', /Unknown track/.test(await map.innerText()));

    // ── Live cursor strip has its own row: never over the map, no reflow on hover ──
    const boxes = () => p.evaluate(() => Object.fromEntries(['[data-testid=cursor-strip]', '.telemetry-map', '.telemetry-analysis']
      .map(sel => { const r = document.querySelector(sel)?.getBoundingClientRect(); return [sel, r ? [r.x, r.y, r.width, r.height].map(Math.round) : null]; })));
    await p.mouse.move(0, 0); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const idle = await boxes();
    const cbox = await chart.boundingBox();
    await p.mouse.move(cbox.x + cbox.width * 0.55, cbox.y + 40); await p.waitForTimeout(300);
    const hovering = await boxes();
    const strip = hovering['[data-testid=cursor-strip]'], mapBox = hovering['.telemetry-map'];
    check('live cursor strip sits above the track map, never over it', !!strip && !!mapBox && strip[1] + strip[3] <= mapBox[1], `strip ${strip} map ${mapBox}`);
    check('hovering a chart does not move the map, panel or strip', JSON.stringify(idle) === JSON.stringify(hovering));
    check('strip shows live values while hovering', (await p.locator('[data-testid=cursor-strip][data-active]').count()) === 1);
    await p.mouse.move(0, 0);

    // ── Map: schematic-outline warning readable, never over the track; whole outline visible ──
    const mapGeom = () => p.evaluate(() => {
      const m = document.querySelector('.telemetry-map'), draw = m.querySelector('[data-map-drawing]');
      const warn = m.querySelector('[data-map-warning]'), d = draw.getBoundingClientRect();
      const vc = document.querySelector('.telemetry-visuals').getBoundingClientRect(), strip = document.querySelector('[data-testid=cursor-strip]').getBoundingClientRect();
      const vTop = Math.max(vc.top, strip.bottom), vBot = Math.min(vc.bottom, innerHeight);
      let t = Infinity, b = -Infinity, l = Infinity, r = -Infinity;
      for (const e of draw.querySelector('svg').querySelectorAll('path[fill="none"][stroke]')) { const q = e.getBoundingClientRect(); if (q.width < 4) continue; t = Math.min(t, q.top); b = Math.max(b, q.bottom); l = Math.min(l, q.left); r = Math.max(r, q.right); }
      const w = warn?.getBoundingClientRect();
      const style = warn && getComputedStyle(warn);
      return {
        warnShown: !!w && w.height > 0 && style.visibility !== 'hidden' && style.display !== 'none' && /Schematic outline/.test(warn.textContent),
        warnInView: !!w && w.top >= vTop - 0.5 && w.bottom <= vBot + 0.5,
        warnClearOfTrack: !!w && !(w.bottom > t && w.top < b && w.right > l && w.left < r),
        outlineInFrame: t >= d.top - 0.5 && b <= d.bottom + 0.5 && l >= d.left - 0.5 && r <= d.right + 0.5,
        outlineInView: t >= vTop - 0.5 && b <= vBot + 0.5,
      };
    });
    const g0 = await mapGeom();
    check('schematic-outline warning is shown, readable and not over the track', g0.warnShown && g0.warnInView && g0.warnClearOfTrack, JSON.stringify(g0));
    check('whole track outline is inside the map drawing area and on screen', g0.outlineInFrame && g0.outlineInView, JSON.stringify(g0));
    await p.evaluate(() => { const v = document.querySelector('.telemetry-visuals'); v.scrollTop = v.scrollHeight; }); await p.waitForTimeout(250);
    const cb2 = await chart.boundingBox(); if (cb2) { await p.mouse.move(cb2.x + cb2.width * 0.5, cb2.y + cb2.height - 30); await p.waitForTimeout(250); }
    const g1 = await mapGeom();
    check('scrolled to the charts with a cursor: warning and outline stay fully visible', g1.warnInView && g1.warnClearOfTrack && g1.outlineInView, JSON.stringify(g1));
    await p.evaluate(() => { document.querySelector('.telemetry-visuals').scrollTop = 0; }); await p.mouse.move(0, 0);

    // ── Adjustable analysis panel (Phase IV) ───────────────────────────────
    const splitter = p.locator('[role=separator][aria-orientation=vertical]');
    const w0 = Number(await splitter.getAttribute('aria-valuenow'));
    await splitter.focus(); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
    const w1 = Number(await splitter.getAttribute('aria-valuenow'));
    const panelW = await p.locator('.telemetry-analysis').evaluate(el => Math.round(el.getBoundingClientRect().width));
    check('analysis panel resizes from the keyboard', w1 === w0 + 32 && Math.abs(panelW - w1) <= 1, `${w0} → ${w1}, rendered ${panelW}`);
    await p.keyboard.press('End');

    // ── ARIA tabs ──────────────────────────────────────────────────────────
    await p.locator('#tab-plan').focus(); await p.keyboard.press('ArrowRight');
    check('analysis tabs: arrow-key navigation', (await p.locator('#tab-corner').getAttribute('aria-selected')) === 'true');

    // ── Dashboard after client-side navigation ─────────────────────────────
    await p.locator('nav a[href="/dashboard"]').first().click(); await p.waitForURL('**/dashboard'); await p.waitForTimeout(600);
    const dash = await p.locator('main').innerText();
    check('dashboard shows latest analysis and recent laps', /Latest analysis/.test(dash) && /Recent laps/.test(dash));
    check('dashboard shows no simulated ranking', !/Top \d+%|Faster than|Est\. rank/i.test(dash));
    check('progress is not drawn without two laps on one recognised circuit', /Progress appears after two laps on the same circuit/.test(dash));

    // ── Collapsible sidebar (Phase IV) ─────────────────────────────────────
    const wide = await p.locator('main#main-content').evaluate(el => el.getBoundingClientRect().width);
    await p.locator('button[aria-label="Collapse sidebar"]').click(); await p.waitForTimeout(300);
    const wider = await p.locator('main#main-content').evaluate(el => el.getBoundingClientRect().width);
    check('sidebar collapses to an icon rail and gives the page more width', wider - wide > 120, `${Math.round(wide)} → ${Math.round(wider)} px`);
    check('collapsed rail keeps named links', (await p.locator('nav a[aria-label="Telemetry"]').count()) === 1);
    await p.reload({ waitUntil: 'networkidle' });
    check('rail state persists across reloads', (await p.locator('button[aria-label="Expand sidebar"]').count()) === 1);
    await p.locator('button[aria-label="Expand sidebar"]').click(); await p.waitForTimeout(200);

    // ── Photo credits (Phase IV) ───────────────────────────────────────────
    await p.goto(BASE + '/', { waitUntil: 'networkidle' });
    check('hero photograph credit is visible with licence link', await p.locator('a[href="https://creativecommons.org/licenses/by/2.0/"]').first().isVisible());
    await p.goto(BASE + '/credits', { waitUntil: 'networkidle' });
    check('credits page lists every photograph with a licence', (await p.locator('main li a[href*="creativecommons.org"]').count()) === 26);

    // ── Academy deep link and lesson ───────────────────────────────────────
    await p.goto(BASE + '/academy?module=m3', { waitUntil: 'networkidle' });
    check('Academy ?module= deep link', /Throttle/i.test(await p.locator('h2.apex-page-title').innerText()));

    // ── Skip link, tooltip, language ───────────────────────────────────────
    await p.goto(BASE + '/sessions', { waitUntil: 'networkidle' });
    await p.keyboard.press('Tab');
    check('skip link is the first focus stop', await p.evaluate(() => document.activeElement?.className.includes('skip-link')));
    await p.locator('header a[data-tip]').focus();
    // 300 ms show delay + fade: poll the settled value (up to 2 s) instead of sampling mid-transition.
    const tipOpacity = () => p.evaluate(() => getComputedStyle(document.querySelector('header a[data-tip]'), '::after').opacity);
    await p.waitForFunction(() => getComputedStyle(document.querySelector('header a[data-tip]'), '::after').opacity === '1', null, { timeout: 2000 }).catch(() => {});
    const op = await tipOpacity();
    check('tooltip on keyboard focus', op === '1', `opacity ${op}, focus-visible ${await p.evaluate(() => document.activeElement?.matches(':focus-visible'))}`);
    await p.locator('button[lang=ru]').first().click(); await p.waitForTimeout(300);
    check('language switch updates document and copy', (await p.locator('html').getAttribute('lang')) === 'ru' && /Сохранённые загрузки/.test(await p.locator('main').innerText()));
    await ctx.close();

    // ── First-visit onboarding + profile ───────────────────────────────────
    const ctx2 = await context(browser, 'en', { width: 1440, height: 900 }, false);
    const q = await ctx2.newPage(); q.on('pageerror', e => errors.push(String(e)));
    await q.goto(BASE + '/profile', { waitUntil: 'networkidle' }); await q.waitForTimeout(400);
    check('onboarding is a modal dialog', (await q.locator('[role=dialog][aria-modal=true]').count()) === 1);
    await q.keyboard.press('Escape'); await q.waitForTimeout(300);
    check('onboarding closes on Escape', (await q.locator('[role=dialog]').count()) === 0);
    await q.locator('input').first().fill('Test Driver');
    await q.locator('button:has-text("Create profile")').last().click();
    await q.waitForFunction(() => document.querySelector('h1')?.innerText.includes('Test Driver'), null, { timeout: 8000 }).catch(() => {});
    check('profile created', (await q.locator('h1').innerText()).includes('Test Driver'));
    await q.locator('button:has-text("Delete")').first().click();
    check('profile deletion asks for confirmation', (await q.locator('[role=alertdialog]').count()) === 1);
    await ctx2.close();

    // ── Mobile navigation ──────────────────────────────────────────────────
    const ctx3 = await context(browser, 'ru', { width: 390, height: 844 });
    const m = await ctx3.newPage(); m.on('pageerror', e => errors.push(String(e)));
    await m.goto(BASE + '/academy', { waitUntil: 'networkidle' });
    await m.locator('button[aria-controls=mobile-app-navigation]').click();
    check('mobile navigation opens', await m.locator('#mobile-app-navigation').isVisible());
    await m.keyboard.press('Escape');
    check('mobile navigation closes on Escape', (await m.locator('#mobile-app-navigation').count()) === 0);
    for (const r of ['/', '/telemetry', '/dashboard', '/sessions', '/tracks', '/cars', '/download']) {
      await m.goto(BASE + r, { waitUntil: 'networkidle' });
      const over = await m.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      check(`no horizontal overflow at 390 px (RU) ${r}`, over <= 1, `${over}px`);
    }
    await ctx3.close();
    check('no uncaught page errors', errors.length === 0, errors.join(' | ').slice(0, 200));
  } finally {
    await browser.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  const failed = results.filter(r => !r).length;
  console.log(`\n${results.length - failed}/${results.length} passed on ${BROWSER}`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
