"use client";

import { useMemo } from "react";
import { useCopy, useLang, locales } from "@/shared/i18n/react";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { CHART } from "@/lib/ui/chartTheme";
import type { LapHistoryEntry } from "@/types/extended";

const fmtMs = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}.${String(Math.round(ms % 1000)).padStart(3, "0")}`;
const signed = (ms: number) => `${ms > 0 ? "+" : ms < 0 ? "−" : "±"}${Math.abs(ms / 1000).toFixed(3)}`;

export type ProgressGroup = { track: string; car: string | null; carsMixed: boolean; laps: LapHistoryEntry[] };

/**
 * Comparable laps only: same recognised circuit (from the file name) and, when the files
 * name a car, the same car. Laps without a recognised track are never compared.
 * Prefers the group of the most recent lap; returns null when no group has 2+ laps.
 */
export function comparableGroup(history: LapHistoryEntry[]): ProgressGroup | null {
  const groups = new Map<string, LapHistoryEntry[]>();
  for (const e of history) {
    if (!e.track || !(e.lapTimeMs > 0)) continue;
    const key = `${e.track}\u0000${e.car ?? ""}`;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  const ordered = history.map(e => `${e.track}\u0000${e.car ?? ""}`);
  const key = ordered.find(k => (groups.get(k)?.length ?? 0) >= 2);
  if (!key) return null;
  const laps = [...groups.get(key)!].sort((a, b) => a.uploadedAt.localeCompare(b.uploadedAt));
  const [track, car] = key.split("\u0000");
  return { track, car: car || null, carsMixed: false, laps };
}

/** Lap-time and technique-score progression for one comparable group. */
export function Progression({ group }: { group: ProgressGroup }) {
  const copy = useCopy();
  const { lang } = useLang();
  const [ref, width] = useElementWidth<HTMLDivElement>(720);
  const laps = group.laps;
  const n = laps.length;
  const best = laps.reduce((b, e) => (e.lapTimeMs < b.lapTimeMs ? e : b), laps[0]);
  const first = laps[0], last = laps[n - 1];
  const change = last.lapTimeMs - first.lapTimeMs;
  const dateFmt = (iso: string) => new Date(iso).toLocaleDateString(locales[lang], { day: "2-digit", month: "short" });

  const W = Math.max(300, width), padL = 78, padR = 20;
  const H1 = 214, top1 = 40, bot1 = 30;   // lap-time panel
  const H2 = 104, top2 = 40, bot2 = 14;   // score panel
  const xAt = (i: number) => padL + (n === 1 ? 0.5 : i / (n - 1)) * (W - padL - padR);

  const times = laps.map(e => e.lapTimeMs);
  const tMin = Math.min(...times), tMax = Math.max(...times);
  const spanT = Math.max(tMax - tMin, 400);
  const lo = tMin - spanT * 0.18, hi = tMax + spanT * 0.18;
  // Faster is up: the y axis is inverted so improvement reads as an upward line.
  const yT = (ms: number) => top1 + ((ms - lo) / (hi - lo)) * (H1 - top1 - bot1);
  const ticks = useMemo(() => {
    const raw = (hi - lo) / 3;
    const steps = [100, 200, 250, 500, 1000, 2000, 5000, 10000];
    const step = steps.find(s => s >= raw) ?? 10000;
    const out: number[] = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) out.push(v);
    return out;
  }, [lo, hi]);

  let running = Infinity;
  const bestPath = laps.map((e, i) => {
    running = Math.min(running, e.lapTimeMs);
    const y = yT(running);
    return i === 0 ? `M${xAt(0)} ${y}` : `H${xAt(i)} V${y}`;
  }).join("");
  const line = laps.map((e, i) => `${i ? "L" : "M"}${xAt(i).toFixed(1)} ${yT(e.lapTimeMs).toFixed(1)}`).join("");

  const yS = (v: number) => top2 + (1 - v / 100) * (H2 - top2 - bot2);
  const scoreLine = laps.map((e, i) => `${i ? "L" : "M"}${xAt(i).toFixed(1)} ${yS(e.overallScore).toFixed(1)}`).join("");
  const showEvery = Math.max(1, Math.ceil(n / Math.max(2, Math.floor((W - padL) / 90))));

  const summary = copy("ds.db.pg.summary")
    .replace("{0}", String(n)).replace("{1}", copy(group.track)).replace("{2}", fmtMs(best.lapTimeMs)).replace("{3}", signed(change));

  return (
    <div ref={ref} className="min-w-0">
      <dl className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
        <div>
          <dt className="apex-label">{copy("ds.db.pg.pb")}</dt>
          <dd className="apex-value mt-1.5 text-2xl">{fmtMs(best.lapTimeMs)}</dd>
          <dd className="mt-1 font-mono text-2xs text-zinc-500">{copy("ds.db.pg.lapN").replace("{0}", String(laps.indexOf(best) + 1))} · {dateFmt(best.uploadedAt)}</dd>
        </div>
        <div>
          <dt className="apex-label">{copy("ds.db.pg.latest")}</dt>
          <dd className="apex-value mt-1.5 text-2xl">{fmtMs(last.lapTimeMs)}</dd>
          <dd className={last.lapTimeMs === best.lapTimeMs ? "mt-1 font-mono text-2xs text-zinc-300" : "mt-1 font-mono text-2xs text-red-300"}>
            {last.lapTimeMs === best.lapTimeMs ? copy("ds.db.pg.isPb") : `${signed(last.lapTimeMs - best.lapTimeMs)} ${copy("ds.db.pg.toPb")}`}
          </dd>
        </div>
        <div>
          <dt className="apex-label">{copy("ds.db.pg.change")}</dt>
          <dd className={`apex-value mt-1.5 text-2xl ${change < 0 ? "text-teal-300" : change > 0 ? "text-red-300" : ""}`}>{signed(change)}<span className="apex-unit">s</span></dd>
          <dd className="mt-1 font-mono text-2xs text-zinc-500">{copy("ds.db.pg.sinceFirst")}</dd>
        </div>
        <div>
          <dt className="apex-label">{copy("ds.db.pg.score")}</dt>
          <dd className="apex-value mt-1.5 text-2xl">{last.overallScore}<span className="apex-unit">/100</span></dd>
          <dd className="mt-1 font-mono text-2xs text-zinc-500">{signed((last.overallScore - first.overallScore) * 1000).replace(".000", "")} {copy("ds.db.pg.pts")}</dd>
        </div>
      </dl>

      <figure className="mt-6">
        <svg viewBox={`0 0 ${W} ${H1 + H2}`} width="100%" height={H1 + H2} role="img" aria-label={summary} className="block">
          <text x={0} y={14} fontSize={11} fill={CHART.axisStrong} fontFamily={CHART.font}>{copy("ds.db.pg.lapTime")}<tspan fill={CHART.axis} dx={10}>{copy("ds.db.pg.fasterUp")}</tspan></text>
          {ticks.map(v => (
            <g key={v}>
              <line x1={padL} x2={W - padR} y1={yT(v)} y2={yT(v)} stroke={CHART.grid} />
              <text x={padL - 8} y={yT(v) + 3.5} textAnchor="end" fontSize={10.5} fill={CHART.axis} fontFamily={CHART.font}>{fmtMs(v)}</text>
            </g>
          ))}
          <path d={bestPath} fill="none" stroke={CHART.ref} strokeWidth={1.25} strokeDasharray="4 3" />
          <path d={line} fill="none" stroke={CHART.cursor} strokeWidth={1.75} strokeLinejoin="round" />
          {laps.map((e, i) => {
            const isBest = e === best;
            const x = xAt(i), y = yT(e.lapTimeMs);
            return (
              <g key={e.id}>
                <circle cx={x} cy={y} r={isBest ? 5 : 3.5} fill={isBest ? CHART.cursor : CHART.bg} stroke={CHART.cursor} strokeWidth={1.5} />
                {isBest && (
                  <g>
                    <rect x={x > W / 2 ? x - 110 : x + 12} y={y - 9.5} width={98} height={19} rx={3} fill="#18181b" stroke={CHART.gridStrong} />
                    <text x={x > W / 2 ? x - 61 : x + 61} y={y + 4} textAnchor="middle" fontSize={11} fontWeight={600} fill="#fafafa" fontFamily={CHART.font}>PB {fmtMs(e.lapTimeMs)}</text>
                  </g>
                )}
                {(i % showEvery === 0 || i === n - 1) && (
                  <text x={x} y={H1 - 10} textAnchor={n === 1 ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize={10.5} fill={CHART.axis} fontFamily={CHART.font}>
                    #{i + 1} · {dateFmt(e.uploadedAt)}
                  </text>
                )}
              </g>
            );
          })}

          <g transform={`translate(0 ${H1})`}>
            <line x1={0} x2={W} y1={0} y2={0} stroke={CHART.gridStrong} />
            <text x={0} y={20} fontSize={11} fill={CHART.axisStrong} fontFamily={CHART.font}>{copy("ds.db.pg.score")}<tspan fill={CHART.axis} dx={10}>0–100</tspan></text>
            {[50, 100].map(v => <text key={v} x={padL - 8} y={yS(v) + 3.5} textAnchor="end" fontSize={10.5} fill={CHART.axis} fontFamily={CHART.font}>{v}</text>)}
            {[50, 100].map(v => <line key={v} x1={padL} x2={W - padR} y1={yS(v)} y2={yS(v)} stroke={CHART.grid} />)}
            <path d={scoreLine} fill="none" stroke={CHART.axis} strokeWidth={1.25} />
            {laps.map((e, i) => (
              <g key={e.id}>
                <circle cx={xAt(i)} cy={yS(e.overallScore)} r={2.75} fill={CHART.axisStrong} />
                {(i % showEvery === 0 || i === n - 1) && <text x={xAt(i) + (i === 0 ? 8 : i === n - 1 ? -8 : 0)} y={yS(e.overallScore) + (e.overallScore > 80 ? 15 : -7)} textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize={10.5} fill={CHART.axisStrong} fontFamily={CHART.font}>{e.overallScore}</text>}
              </g>
            ))}
          </g>
        </svg>
        <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-2xs text-zinc-400">
          <span className="flex items-center gap-2"><svg width="20" height="8" aria-hidden="true"><line x1="0" y1="4" x2="20" y2="4" stroke={CHART.cursor} strokeWidth="1.75" /><circle cx="10" cy="4" r="3" fill={CHART.bg} stroke={CHART.cursor} strokeWidth="1.5" /></svg>{copy("ds.db.pg.legendLap")}</span>
          <span className="flex items-center gap-2"><svg width="20" height="8" aria-hidden="true"><line x1="0" y1="4" x2="20" y2="4" stroke={CHART.ref} strokeWidth="1.25" strokeDasharray="4 3" /></svg>{copy("ds.db.pg.legendBest")}</span>
          <span className="text-zinc-500">{copy(group.car ? "ds.db.pg.qualCar" : "ds.db.pg.qualNoCar").replace("{0}", copy(group.track)).replace("{1}", group.car ?? "")}</span>
        </figcaption>
      </figure>
    </div>
  );
}
