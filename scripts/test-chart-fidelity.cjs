/* Run with npm run test:charts. Chart display data must represent recorded telemetry
 * faithfully and must never alter analyser output. Uses the project's TypeScript
 * compiler; no test dependencies. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, ...args); };
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, file);

const { buildChartChannels } = require('../lib/telemetry/analyzer.ts');
const { visibleSeries, valueAt, lapFractions, gridFractions, channel } = require('../lib/telemetry/display.ts');

// Synthetic 100 Hz lap, 90 s, ~4.5 km.
function lap(edit = {}) {
  const rows = []; let d = 0;
  for (let i = 0; i < 9000; i++) {
    const speed = 160 + 90 * Math.sin(i / 700);
    if (i) d += speed / 3.6 / 100;
    rows.push({ time: i / 100, speed, throttle: 100, brake: 0, gear: 4, lapDist: d, ...(edit[i] ?? {}) });
  }
  return rows;
}
const PX = 900;
const series = (rows, key, s = 0, e = 1, px = PX) => visibleSeries(lapFractions(rows), channel(rows, key), s, e, px);
const ok = [];

// ── 1. Short braking spike (one sample) ─────────────────────────────────────
{
  const rows = lap({ 4321: { brake: 85 } });
  const full = series(rows, 'brake');
  assert.equal(full.mode, 'aggregated');
  assert.ok(full.points.some(p => p.i === 4321 && p.v === 85), 'one-sample brake spike drawn at its own sample');
  // Interpolated resampling alone would lose it (documents the original issue).
  const parsed = r => ({ id: 'x', filename: 'x.csv', rows: r, lapTimeMs: 90000, sampleRateHz: 100, channelStats: {} });
  const grid = buildChartChannels(parsed(rows), parsed(lap()), 600).find(c => c.id === 'brake');
  assert.ok(Math.max(...grid.data) * 100 < 85, 'grid resampling hits the spike; move it so the test stays meaningful');
  ok.push('short brake spike');
}

// ── 2. Short throttle change (two-sample lift) ──────────────────────────────
{
  const rows = lap({ 2000: { throttle: 30 }, 2001: { throttle: 0 } });
  const pts = series(rows, 'throttle').points;
  assert.ok(pts.some(p => p.i === 2001 && p.v === 0), 'throttle lift minimum drawn');
  ok.push('short throttle change');
}

// ── 3. Multiple extrema in one column: min, max, first and last all kept ────
{
  const rows = lap({ 5000: { brake: 40 }, 5001: { brake: 0 }, 5002: { brake: 90 }, 5003: { brake: 10 } });
  const x = lapFractions(rows);
  const col = Math.floor(x[5001] * PX);
  const s = col / PX, e = (col + 1) / PX;
  const pts = series(rows, 'brake').points.filter(p => x[p.i] >= s && x[p.i] < e);
  const inCol = rows.map((r, i) => i).filter(i => x[i] >= s && x[i] < e);
  const vals = inCol.map(i => rows[i].brake);
  assert.ok(pts.some(p => p.v === Math.max(...vals)) && pts.some(p => p.v === Math.min(...vals)), 'min and max of the column');
  assert.ok(pts.some(p => p.i === inCol[0]) && pts.some(p => p.i === inCol.at(-1)), 'first and last of the column');
  ok.push('multiple extrema in one column');
}

// ── 4. Sample ordering and recorded positions ───────────────────────────────
{
  const rows = lap({ 3000: { speed: 40 }, 3004: { speed: 300 } });
  const x = lapFractions(rows);
  for (const key of ['speed', 'throttle', 'brake']) {
    const pts = series(rows, key).points;
    for (let k = 1; k < pts.length; k++) {
      assert.ok(pts[k].i > pts[k - 1].i, `${key}: points in recorded order`);
      assert.ok(pts[k].x >= pts[k - 1].x, `${key}: x non-decreasing`);
    }
    for (const p of pts) {
      assert.equal(p.x, x[p.i], `${key}: drawn at its recorded distance`);
      assert.equal(p.v, rows[p.i][key], `${key}: drawn value is the recorded value`);
    }
  }
  // Every raw sample lies within the [min, max] of the drawn points of its column.
  const pts = series(rows, 'speed').points;
  const byCol = new Map();
  for (const p of pts) { const c = Math.min(PX - 1, Math.floor(p.x * PX)); const m = byCol.get(c) ?? [Infinity, -Infinity]; byCol.set(c, [Math.min(m[0], p.v), Math.max(m[1], p.v)]); }
  rows.forEach((r, i) => { const c = Math.min(PX - 1, Math.floor(x[i] * PX)); const m = byCol.get(c); assert.ok(m && r.speed >= m[0] - 1e-9 && r.speed <= m[1] + 1e-9, `sample ${i} outside its column`); });
  ok.push('ordering and recorded positions');
}

// ── 5. Zoomed-range fidelity: raw samples, exactly, when the view is narrow ─
{
  const rows = lap({ 4321: { brake: 85 } });
  const x = lapFractions(rows);
  const s = x[4300], e = x[4400];
  const z = series(rows, 'brake', s, e);
  assert.equal(z.mode, 'raw');
  const expected = rows.map((r, i) => i).filter(i => i >= 4299 && i <= 4401);
  assert.deepEqual(z.points.map(p => p.i), expected, 'every sample in range (plus one beyond each edge)');
  assert.equal(z.samples, 101);
  // Fidelity increases as the range shrinks.
  const full = series(rows, 'speed'), mid = series(rows, 'speed', x[3000], x[6000]);
  const density = (r, span) => r.points.length / span;
  assert.ok(density(mid, x[6000] - x[3000]) > density(full, 1) * 2, 'drawn points per unit distance grow as the range narrows');
  ok.push('zoomed-range fidelity');
}

// ── 6. Reference-lap alignment ──────────────────────────────────────────────
{
  const user = lap(), ref = lap();
  const ux = lapFractions(user), rx = lapFractions(ref);
  assert.deepEqual(ux, rx, 'identical laps align exactly');
  // A reference recorded at half the rate covers the same fraction range, in its own units.
  const half = ref.filter((_, i) => i % 2 === 0);
  const hx = lapFractions(half);
  assert.equal(hx[0], 0); assert.equal(hx.at(-1), 1);
  const v = valueAt(hx, channel(half, 'speed'), ux[4000]).value;
  assert.ok(Math.abs(v - user[4000].speed) < 0.5, 'reference value at the same lap fraction matches');
  // Analytical delta on its published grid spans the same fraction range.
  const g = gridFractions(500); assert.equal(g[0], 0); assert.equal(g.at(-1), 1);
  ok.push('reference-lap alignment');
}

// ── 7. Units: physical values are never normalised ──────────────────────────
{
  const rows = lap();
  const sp = series(rows, 'speed').points.map(p => p.v);
  assert.equal(Math.max(...sp), Math.max(...rows.map(r => r.speed)), 'speed in km/h');
  assert.ok(series(rows, 'throttle').points.every(p => p.v >= 0 && p.v <= 100), 'throttle in %');
  ok.push('measurement units');
}

// ── 8. Cursor value source ──────────────────────────────────────────────────
{
  const rows = lap();
  const x = lapFractions(rows), v = channel(rows, 'speed');
  assert.equal(valueAt(x, v, x[1234]).value, rows[1234].speed, 'exact at a recorded sample');
  const mid = (x[1234] + x[1235]) / 2, r = valueAt(x, v, mid);
  assert.ok(r.value >= Math.min(v[1234], v[1235]) && r.value <= Math.max(v[1234], v[1235]) && r.before === 1234 && r.after === 1235, 'linear between neighbours');
  ok.push('cursor interpolation');
}

// ── 9. Display helpers never alter analyser output ──────────────────────────
{
  const parsed = r => ({ id: 'x', filename: 'x.csv', rows: r, lapTimeMs: 90000, sampleRateHz: 100, channelStats: {} });
  const u = lap({ 4321: { brake: 85 } }), r = lap();
  const before = JSON.stringify(buildChartChannels(parsed(u), parsed(r), 600));
  series(u, 'brake'); series(u, 'speed', 0.2, 0.3); valueAt(lapFractions(u), channel(u, 'speed'), 0.5);
  assert.equal(JSON.stringify(buildChartChannels(parsed(u), parsed(r), 600)), before);
  assert.equal(u[4321].brake, 85);
  ok.push('analyser output unchanged');
}

console.log(`Passed: ${ok.join('; ')}.`);
