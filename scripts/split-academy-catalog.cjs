/* Moves Academy lesson body strings from the core catalog into messages/catalog/academy/*.json,
 * which only the Academy route loads. Module/lesson titles and module descriptions stay in core
 * because other routes display them. Idempotent: run after adding Academy copy to the core files. */
const fs = require('node:fs'), path = require('node:path'), Module = require('node:module'), ts = require('typescript');
const root = path.resolve(__dirname, '..');
const r0 = Module._resolveFilename;
Module._resolveFilename = function (n, ...a) { return r0.call(this, n.startsWith('@/') ? path.join(root, n.slice(2)) : n, ...a); };
require.extensions['.ts'] = (m, f) => m._compile(ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: 1, target: 9, esModuleInterop: true } }).outputText, f);
const { ACADEMY_MODULES } = require('../lib/academy/content.ts');
const keep = new Set();
for (const m of ACADEMY_MODULES) { keep.add(m.title); keep.add(m.description); for (const l of m.lessons) keep.add(l.title); }
const dir = path.join(root, 'messages/catalog'), adir = path.join(dir, 'academy');
fs.mkdirSync(adir, { recursive: true });
const load = (f) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
let moved = 0;
for (const lang of ['sources', 'en', 'ru']) {
  const core = load(path.join(dir, `${lang}.json`)), acad = load(path.join(adir, `${lang}.json`));
  const src = load(path.join(dir, 'sources.json'));
  for (const k of Object.keys(core)) {
    if (!k.startsWith('academy.')) continue;
    if (keep.has(src[k] ?? core[k])) continue;
    acad[k] = core[k]; delete core[k]; if (lang === 'sources') moved++;
  }
  fs.writeFileSync(path.join(dir, `${lang}.json`), JSON.stringify(core, null, 2) + '\n');
  fs.writeFileSync(path.join(adir, `${lang}.json`), JSON.stringify(acad, null, 2) + '\n');
}
console.log(`Moved ${moved} Academy entries; kept ${keep.size} titles/descriptions in core.`);
