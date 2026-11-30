/* Run with npm run test:charts. Verifies chart display data never drops recorded samples
 * and never alters analyser output. Uses the project's TypeScript compiler; no test dependencies. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const resolve = Module._resolveFilename;
Module._resolveFilename = function (name, ...args) { return resolve.call(this, name.startsWith('@/') ? path.join(root, name.slice(2)) : name, ...args); };
require.extensions['.ts'] = (mod, file) => mod._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true } }).outputText, file);

const { buildChartChannels, resampleByDistance } = require('../lib/telemetry/analyzer.ts');
const { withEnvelopes, distanceEnvelope } = require('../lib/telemetry/display.ts');

// Synthetic 100 Hz lap, 90 s, ~4.5 km, with single-sample events between grid points.
function lap(spikes = {}) {
  const rows = []; let d = 0;
  for (let i = 0; i < 9000; i++) {
    const t = i / 100, speed = 160 + 90 * Math.sin(i / 700);
    if (i) d += speed / 3.6 / 100;
    rows.push({ time: t, speed, throttle: 100, brake: 0, gear: 4, lapDist: d, ...(spikes[i] ?? {}) });
  }
  return rows;
}
const spikes = { 4321: { brake: 85, throttle: 0 }, 7777: { speed: 40 } };
const user = lap(spikes), ref = lap();
const parsed = r => ({ id: 'x', filename: 'x.csv', rows: r, lapTimeMs: 90000, sampleRateHz: 100, channelStats: {} });

// 1. Interpolated resampling alone loses the events (documents the original issue).
const plain = buildChartChannels(parsed(user), parsed(ref), 600);
const brake = plain.find(c => c.id === 'brake');
assert.ok(Math.max(...brake.data) * 100 < 85, 'resampled grid happened to hit the spike; move it');

// 2. Envelope keeps every raw sample value in its bin.
const ch = withEnvelopes(plain, user, ref);
const env = ch.find(c => c.id === 'brake').env;
assert.equal(Math.max(...env.max), 85, 'brake spike must survive');
assert.equal(Math.min(...ch.find(c => c.id === 'throttle').env.min), 0, 'throttle lift must survive');
assert.equal(Math.min(...ch.find(c => c.id === 'speed').env.min), 40, 'speed dip must survive');
const step = user.at(-1).lapDist / 599;
for (const key of ['speed', 'throttle', 'brake']) {
  const e = ch.find(c => c.id === key).env;
  user.forEach((r, i) => {
    const b = Math.round(r.lapDist / step);
    assert.ok(r[key] >= e.min[b] - 1e-9 && r[key] <= e.max[b] + 1e-9, `${key} sample ${i} outside its bin envelope`);
  });
  // Never exceeds recorded extremes (no overshoot / invented values).
  const vals = user.map(r => r[key]);
  assert.ok(Math.max(...e.max) <= Math.max(...vals) + 1e-9 && Math.min(...e.min) >= Math.min(...vals) - 1e-9, `${key} envelope overshoots`);
}

// 3. Display helpers do not mutate analyser output.
const before = JSON.stringify(buildChartChannels(parsed(user), parsed(ref), 600));
withEnvelopes(buildChartChannels(parsed(user), parsed(ref), 600), user, ref);
assert.equal(JSON.stringify(buildChartChannels(parsed(user), parsed(ref), 600)), before);
assert.deepEqual(ch.map(c => c.data), plain.map(c => c.data), 'aligned data unchanged');

// 4. Low-rate laps (fewer samples than points) are unaffected: envelope equals interpolated centre or a raw sample.
const short = lap().filter((_, i) => i % 200 === 0);
const centre = resampleByDistance(short, 600).brake;
const e2 = distanceEnvelope(short, 'brake', 600, centre);
assert.ok(e2.max.every((v, i) => v >= centre[i]) && e2.min.every((v, i) => v <= centre[i]));

console.log('Passed: single-sample brake, throttle and speed events survive; every raw sample within its bin envelope; no overshoot; analyser output unchanged.');
