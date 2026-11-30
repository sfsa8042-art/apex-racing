import sources from "../../messages/catalog/sources.json";
import en from "../../messages/catalog/en.json";
import ru from "../../messages/catalog/ru.json";
import baseEn from "../../messages/en.json";
import baseRu from "../../messages/ru.json";
import type { Lang } from "./locale";

type Entry = { source: string; en: string; ru: string };
type Pattern = Entry & { regex: RegExp; slots: string[]; specificity: number; lit: string };
const normalise = (s: string) => s.replace(/&nbsp;/g," ").replace(/\s+/g, " ").trim();
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const exact: Record<Lang, Map<string, string>> = { en: new Map(), ru: new Map() };
const patterns: Record<Lang, Pattern[]> = { en: [], ru: [] };
const MEMO_LIMIT = 4000;
const memo: Record<Lang, Map<string, string>> = { en: new Map(), ru: new Map() };
type Catalog = { sources: Record<string, string>; en: Record<string, string>; ru: Record<string, string> };
const catalogs: Catalog[] = [{ sources, en, ru }];

function catalogEntries({ sources: src, en: e, ru: r }: Catalog): Entry[] {
  return Object.keys(src).map(id => ({ source: src[id], en: e[id], ru: r[id] }));
}

function addBase(out: Entry[], a: unknown, b: unknown) {
  if (typeof a === "string" && typeof b === "string") out.push({ source: a, en: a, ru: b });
  else if (a && b && typeof a === "object" && typeof b === "object") {
    for (const key of Object.keys(a)) addBase(out, (a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]);
  }
}

function addEntry(entry: Entry) {
  for (const lang of ["en", "ru"] as const) {
    // Prefer direct translations over reverse aliases where several labels coincide.
    for (const source of [entry.source, entry.en, entry.ru]) {
      const key = normalise(source);
      if (!/\{\d+\}/.test(key)) {
        if (!exact[lang].has(key)) exact[lang].set(key, entry[lang]);
        continue;
      }
      const slots: string[] = [];
      let pos = 0, body = "";
      const shortUnit = /^\{\d+\}\s*(?:s|ms|m|h|d|km|km\/h|hp|kg|с|мс|м|ч|д|км|км\/ч|кг|%|×)$/.test(key);
      for (const match of Array.from(key.matchAll(/\{(\d+)\}/g))) {
        const after = key.slice(match.index! + match[0].length);
        const before = key.slice(0, match.index);
        const numeric = shortUnit || /^(?:\s*(?:км\/ч|km\/h|мс|ms|[smhсдмч%×]|секунд|метр|раз|times)(?![A-Za-zА-Яа-я])|%)/.test(after)
          || /^(?:Поворот|Turn) $/.test(before)
          || /^\s*(?:повторных|серьёзных|замечаний|коррекций|brake reapplications|technique observations)/i.test(after);
        const capture = numeric ? "([-+−]?\\d[\\d.,: ]*)" : key.startsWith("{0}") ? "([^,;!?]*?)" : "(.*?)";
        const prefix = escape(key.slice(pos, match.index));
        body += !after && prefix.endsWith(" ") ? prefix.slice(0,-1) + `(?: ${capture})?` : prefix + capture;
        slots.push(match[1]); pos = match.index! + match[0].length;
      }
      body += escape(key.slice(pos));
      // Longest literal fragment (trimmed: one trailing space may be optional in the regex).
      // A key that does not contain it cannot match, so the regex is skipped (pure speed-up).
      const lit = key.split(/\{\d+\}/).map(p => p.trim()).reduce((a, b) => (b.length > a.length ? b : a), "");
      patterns[lang].push({ ...entry, regex: new RegExp(`^${body}$`, "u"), slots,
        specificity: key.replace(/\{\d+\}/g, "").length, lit });
    }
  }
}

/** (Re)build the lookup index: core catalog, then registered catalogs, then the base dictionaries. */
function build() {
  for (const lang of ["en", "ru"] as const) { exact[lang].clear(); patterns[lang].length = 0; memo[lang].clear(); }
  const all: Entry[] = catalogs.flatMap(catalogEntries);
  addBase(all, baseEn, baseRu);
  all.forEach(addEntry);
  for (const lang of ["en", "ru"] as const) patterns[lang].sort((a,b) => b.specificity - a.specificity);
}

/**
 * Register an additional catalog (e.g. Academy lesson text, loaded only by the Academy route).
 * Idempotent per catalog object. Rebuilds the index so lookups stay deterministic.
 */
export function registerCatalog(catalog: Catalog) {
  if (catalogs.includes(catalog)) return;
  catalogs.push(catalog);
  build();
}

build();

/** Pure presentation adapter. Never changes telemetry, saved IDs or API payloads.
 * Source aliases also cover historical diagnostics saved before localisation.
 * Locale is explicit: concurrent requests never share mutable language state.
 */

/** Pure presentation adapter (see translateUncached). Top-level results are memoised per
 * language: catalogs are static, and pattern matching over hundreds of templates was the
 * dominant render cost in the telemetry workspace. The cache is bounded. */
export function translateText(value: string, lang: Lang, depth = 0): string {
  if (depth > 0 || !value) return translateUncached(value, lang, depth);
  const cache = memo[lang];
  const hit = cache.get(value);
  if (hit !== undefined) return hit;
  const out = translateUncached(value, lang, 0);
  if (cache.size >= MEMO_LIMIT) cache.clear();
  cache.set(value, out);
  return out;
}

function translateUncached(value: string, lang: Lang, depth = 0): string {
  if (!value || depth > 6) return value;
  if (/^[—–−]+$/.test(value.trim())) return value;
  const focus = /^Главное — (.+?)(?: \((Поворот \d+)\))?$/.exec(value);
  if (focus && lang === "en") {
    const title = focus[1][0].toUpperCase() + focus[1].slice(1);
    return `Main focus — ${translateText(title, lang, depth + 1)}${focus[2] ? ` (${translateText(focus[2], lang, depth + 1)})` : ""}`;
  }
  const key = normalise(value);
  for (const c of catalogs) {
    const dict = c[lang];
    if (Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  }
  const direct = exact[lang].get(key);
  if (direct !== undefined) return (value.match(/^ +/)?.[0] ?? "") + direct + (value.match(/ +$/)?.[0] ?? "");
  if (value.includes("\n")) return value.split("\n").map(line => translateText(line,lang,depth+1)).join("\n");
  for (const pattern of patterns[lang]) {
    if (pattern.lit && !key.includes(pattern.lit)) continue;
    const match = pattern.regex.exec(key);
    if (!match) continue;
    const params: Record<string,string> = {};
    pattern.slots.forEach((slot,i) => { params[slot] = translateText(match[i+1] ?? "", lang, depth+1); });
    return (value.match(/^ +/)?.[0] ?? "")
      + pattern[lang].replace(/\{(\d+)\}/g, (_, slot: string) => params[slot] ?? "")
      + (value.match(/ +$/)?.[0] ?? "");
  }
  // Several legacy diagnostics are assembled from complete sentences.
  const parts = value.split(/(?<=[.!?])\s+(?=[A-ZА-ЯЁ0-9])/);
  if (parts.length > 1) return parts.map(part => translateText(part,lang,depth+1)).join(" ");
  const wrapped = value.match(/^(\s*\()(.*)(\)\s*)$/);
  if (wrapped) return wrapped[1] + translateText(wrapped[2],lang,depth+1) + wrapped[3];
  const colon = value.indexOf(": ");
  if (colon >= 0) return translateText(value.slice(0,colon),lang,depth+1) + ": " + translateText(value.slice(colon+2),lang,depth+1);
  const list = value.split(/,\s+(?=[A-Za-zА-Яа-яЁё])/);
  if (list.length > 1) return list.map(part=>translateText(part,lang,depth+1)).join(", ");
  return value;
}

/** Translate text nodes only; React elements, numbers and user data stay intact. */
export function localiseText<T>(value: T, lang: Lang): T {
  if (typeof value === "string") return translateText(value,lang) as T;
  if (Array.isArray(value)) return value.map(item => localiseText(item,lang)) as T;
  return value;
}
