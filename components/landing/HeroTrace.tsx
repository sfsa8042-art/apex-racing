"use client";

import { useCopy } from "@/context/LanguageContext";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { CHART, CHANNEL_COLOR } from "@/lib/ui/chartTheme";
import type { SampleTrace } from "./LandingPage";

/** Local speed minima with real prominence — the corner apexes of the lap. */
function apexes(speed: number[], minDrop = 12): number[] {
  const out: number[] = [];
  for (let i = 1; i < speed.length - 1; i++) {
    if (!(speed[i] <= speed[i - 1] && speed[i] < speed[i + 1])) continue;
    let l = i, r = i;
    let maxL = speed[i], maxR = speed[i];
    while (l > 0 && speed[l - 1] >= speed[i]) { l--; maxL = Math.max(maxL, speed[l]); if (maxL - speed[i] >= minDrop) break; }
    while (r < speed.length - 1 && speed[r + 1] >= speed[i]) { r++; maxR = Math.max(maxR, speed[r]); if (maxR - speed[i] >= minDrop) break; }
    if (Math.min(maxL, maxR) - speed[i] >= minDrop) out.push(i);
  }
  return out;
}

/**
 * Signature element of the hero: the real channels of the built-in sample lap,
 * drawn with the same exact-polyline rules as the workspace charts.
 * The brand annotation layer marks each corner apex (measured local speed minimum)
 * with a hairline — the one place lime touches a trace, as a label, never as data colour.
 */
export function HeroTrace({ trace }: { trace: SampleTrace }) {
  const copy = useCopy();
  const [ref, width] = useElementWidth<HTMLDivElement>(1200);
  const W = Math.max(320, width), H = 156, padT = 26, padB = 22, laneSpeed = 70, gap = 12, laneIn = 26;
  const n = trace.time.length;
  const t0 = trace.time[0], t1 = trace.time[n - 1];
  const x = (t: number) => ((t - t0) / (t1 - t0 || 1)) * W;
  const sMax = Math.ceil(Math.max(...trace.speed) / 50) * 50;
  const ySpeed = (v: number) => padT + laneSpeed - (v / sMax) * laneSpeed;
  const yIn = (v: number, top: number) => top + laneIn - (Math.max(0, Math.min(100, v)) / 100) * laneIn;
  const line = (vals: number[], y: (v: number) => number) => vals.map((v, i) => `${i ? "L" : "M"}${x(trace.time[i]).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const inTop = padT + laneSpeed + gap;
  const apexIdx = apexes(trace.speed);
  const seconds = Array.from({ length: Math.floor(t1 - t0) + 1 }, (_, i) => t0 + i).filter(s => s <= t1);

  return (
    <figure ref={ref} className="relative w-full">
      <figcaption className="apex-container flex flex-wrap items-center gap-x-5 gap-y-1 pb-3 text-2xs text-zinc-400">
        <span className="font-mono uppercase tracking-[0.06em] text-zinc-300">{copy("ds.l.trace.label")}</span>
        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: CHANNEL_COLOR.speed }} />{copy("ds.l.trace.speed")}</span>
        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: CHANNEL_COLOR.throttle }} />{copy("ds.l.trace.throttle")}</span>
        <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: CHANNEL_COLOR.brake }} />{copy("ds.l.trace.brake")}</span>
        {apexIdx.length > 0 && <span className="flex items-center gap-1.5"><span aria-hidden="true" className="h-3 w-px bg-lime-400" />{copy("ds.l.trace.apex")}</span>}
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" aria-label={copy("ds.l.trace.alt")} className="block">
        <defs>
          <linearGradient id="hero-speed-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHANNEL_COLOR.speed} stopOpacity="0.10" />
            <stop offset="100%" stopColor={CHANNEL_COLOR.speed} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map(f => <line key={f} x1={0} x2={W} y1={padT + laneSpeed * f} y2={padT + laneSpeed * f} stroke={CHART.grid} />)}
        <line x1={0} x2={W} y1={inTop + laneIn} y2={inTop + laneIn} stroke={CHART.grid} />
        {seconds.map(s => (
          <g key={s}>
            <line x1={x(s)} x2={x(s)} y1={H - padB} y2={H - padB + 4} stroke={CHART.gridStrong} />
            {(W > 640 || s % 2 === 0) && <text x={s === seconds[0] ? x(s) + 6 : s === seconds[seconds.length - 1] ? x(s) - 6 : x(s)} y={H - 6}
              textAnchor={s === seconds[0] ? "start" : s === seconds[seconds.length - 1] ? "end" : "middle"} fontSize={10} fill={CHART.axis} fontFamily={CHART.font}>{s.toFixed(0)}{copy(" с")}</text>}
          </g>
        ))}
        {apexIdx.map((i, k) => {
          const ax = x(trace.time[i]);
          const anchor = ax < 40 ? "start" : ax > W - 40 ? "end" : "middle";
          return (
            <g key={i} aria-hidden="true">
              <line x1={ax} x2={ax} y1={padT - 6} y2={inTop + laneIn} stroke="rgb(var(--accent-400))" strokeOpacity={0.55} strokeWidth={1} />
              <text x={ax} y={padT - 11} textAnchor={anchor} fontSize={10} letterSpacing="0.08em" fill="rgb(var(--accent-400))" fontFamily={CHART.font}>APEX {k + 1}</text>
              <text x={ax + (anchor === "end" ? -6 : 6)} y={ySpeed(trace.speed[i]) + 14} textAnchor={anchor === "end" ? "end" : "start"} fontSize={10} fill={CHART.axis} fontFamily={CHART.font} stroke={CHART.bg} strokeWidth={3} paintOrder="stroke">{Math.round(trace.speed[i])}</text>
            </g>
          );
        })}
        <path d={`${line(trace.speed, ySpeed)}L${W} ${padT + laneSpeed}L0 ${padT + laneSpeed}Z`} fill="url(#hero-speed-fill)" />
        <path d={line(trace.speed, ySpeed)} fill="none" stroke={CHANNEL_COLOR.speed} strokeWidth={1.75} strokeLinejoin="round" />
        <path d={line(trace.throttle, v => yIn(v, inTop))} fill="none" stroke={CHANNEL_COLOR.throttle} strokeWidth={1.25} strokeLinejoin="round" strokeOpacity={0.9} />
        <path d={line(trace.brake, v => yIn(v, inTop))} fill="none" stroke={CHANNEL_COLOR.brake} strokeWidth={1.25} strokeLinejoin="round" strokeOpacity={0.9} />
        <text x={W - 8} y={padT + 10} textAnchor="end" fontSize={10} fill={CHART.axis} fontFamily={CHART.font} stroke={CHART.bg} strokeWidth={3} paintOrder="stroke">{sMax} {copy("ui.024")}</text>
      </svg>
    </figure>
  );
}
