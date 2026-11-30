"use client";
import { useCopy } from "../../shared/i18n/react";

import { useMemo, useId } from "react";
import type { DeltaResult } from "@/types/telemetry";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { CHART } from "@/lib/ui/chartTheme";
import { gridFractions, visibleSeries, valueAt } from "@/lib/telemetry/display";
import { FULL_VIEW, fmtDist, type ChartView } from "./TelemetryChart";

interface DeltaChartProps {
  delta: DeltaResult;
  totalDistM: number;
  height?: number;
  className?: string;
  highlightSegment?: { startDist: number; endDist: number } | null;
  view?: ChartView;
  cursor?: number | null;
  onCursorChange?: (f: number | null) => void;
}

const PAD = { top: 10, right: 12, bottom: 22, left: 44 };
const fmtS = (v: number, d = 2) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(d);

/**
 * Analyser cumulative time delta vs reference, synchronised with the telemetry chart's
 * view and cursor. Loss = above zero, "+" sign, warm red; gain = below zero, "−", teal.
 * Values are drawn exactly as published by the analyser (no re-smoothing here).
 */
export function DeltaChart({ delta, totalDistM, height = 160, className, highlightSegment, view = FULL_VIEW, cursor = null, onCursorChange }: DeltaChartProps) {
  const copy = useCopy();
  const uid = useId().replace(/:/g, "");
  const [wrapRef, width] = useElementWidth<HTMLDivElement>(800);
  const W = Math.max(280, width);
  const cW = W - PAD.left - PAD.right, cH = height - PAD.top - PAD.bottom;
  const raw = delta.cumulativeDeltaS;
  const span = view.end - view.start;

  const geom = useMemo(() => {
    if (!raw.length) return null;
    const x = gridFractions(raw.length);
    const minV = Math.min(...raw, -0.05), maxV = Math.max(...raw, 0.05);
    const toX = (f: number) => PAD.left + ((f - view.start) / span) * cW;
    const toY = (v: number) => PAD.top + cH - ((v - minV) / (maxV - minV)) * cH;
    const s = visibleSeries(x, raw, view.start, view.end, cW);
    const line = s.points.map((p, i) => `${i ? "L" : "M"}${toX(p.x).toFixed(1)} ${toY(p.v).toFixed(1)}`).join("");
    const first = s.points[0], last = s.points.at(-1);
    const zeroY = toY(0);
    const area = first && last ? `${line}L${toX(last.x).toFixed(1)} ${zeroY.toFixed(1)}L${toX(first.x).toFixed(1)} ${zeroY.toFixed(1)}Z` : "";
    const r3 = (maxV - minV) / 3, mag = Math.pow(10, Math.floor(Math.log10(r3)));
    const step = [1, 2, 2.5, 5, 10].map(n => n * mag).find(t => t >= r3) ?? 10 * mag;
    const ticks: number[] = [];
    for (let v = Math.ceil(minV / step) * step; v <= maxV + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { x, toX, toY, zeroY, line, area, ticks };
  }, [raw, view.start, view.end, span, cW, cH]);

  if (!geom) {
    return <div className={className} style={{ height }}><div className="flex h-full items-center justify-center text-xs text-zinc-500">{copy("ui.476")}</div></div>;
  }
  const { x, toX, toY, zeroY, line, area, ticks } = geom;
  const worstF = x[delta.worstIdx] ?? 0, worstDelta = raw[delta.worstIdx] ?? 0;
  const inView = (f: number) => f >= view.start && f <= view.end;
  const cur = cursor !== null && inView(cursor) ? valueAt(x, raw, cursor) : null;

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * W;
    onCursorChange?.(view.start + Math.max(0, Math.min(1, (px - PAD.left) / cW)) * span);
  };

  return (
    <div ref={wrapRef} className={className} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height}
        className="block cursor-crosshair touch-pan-y select-none"
        onPointerMove={onMove} onPointerDown={onMove}
        onPointerLeave={e => { if (e.pointerType === "mouse") onCursorChange?.(null); }}
        aria-label={`${copy("ui.477")}. ${copy("ds.delta.summary")}`} role="img">
        <defs>
          <clipPath id={`${uid}-plot`}><rect x={PAD.left} y={0} width={cW} height={height} /></clipPath>
          <clipPath id={`${uid}-above`}><rect x={PAD.left} y={PAD.top} width={cW} height={Math.max(0, zeroY - PAD.top)} /></clipPath>
          <clipPath id={`${uid}-below`}><rect x={PAD.left} y={zeroY} width={cW} height={Math.max(0, PAD.top + cH - zeroY)} /></clipPath>
        </defs>

        {ticks.map(v => (
          <g key={v}>
            {v !== 0 && <line x1={PAD.left} y1={toY(v)} x2={W - PAD.right} y2={toY(v)} stroke={CHART.grid} />}
            <text x={PAD.left - 6} y={toY(v) + 3.5} textAnchor="end" fontSize={10} fill={v === 0 ? CHART.axisStrong : CHART.axis} fontFamily={CHART.font}>{fmtS(v)}</text>
          </g>
        ))}

        {[0, 0.25, 0.5, 0.75, 1].map(t => {
          const f = view.start + t * span, X = PAD.left + t * cW;
          return (
            <g key={t}>
              <line x1={X} y1={PAD.top} x2={X} y2={PAD.top + cH} stroke={CHART.grid} strokeDasharray="2 4" />
              <text x={X} y={height - 6} textAnchor={t === 0 ? "start" : t === 1 ? "end" : "middle"} fontSize={10} fill={CHART.axis} fontFamily={CHART.font}>
                {totalDistM > 0 ? fmtDist(f * totalDistM, copy) : `${(f * 100).toFixed(0)}%`}
              </text>
            </g>
          );
        })}

        {highlightSegment && totalDistM > 0 && (
          <g clipPath={`url(#${uid}-plot)`}>
            <rect x={toX(highlightSegment.startDist / totalDistM)} y={PAD.top} width={Math.max(2, toX(highlightSegment.endDist / totalDistM) - toX(highlightSegment.startDist / totalDistM))} height={cH}
              fill={CHART.warning} fillOpacity={0.08} stroke={CHART.warning} strokeOpacity={0.4} />
          </g>
        )}

        <g clipPath={`url(#${uid}-plot)`}>
          <g clipPath={`url(#${uid}-above)`}>
            <path d={area} fill={CHART.loss} fillOpacity={0.12} />
            <path d={line} fill="none" stroke={CHART.loss} strokeWidth={1.75} strokeLinejoin="round" />
          </g>
          <g clipPath={`url(#${uid}-below)`}>
            <path d={area} fill={CHART.gain} fillOpacity={0.12} />
            <path d={line} fill="none" stroke={CHART.gain} strokeWidth={1.75} strokeLinejoin="round" />
          </g>
        </g>

        <line x1={PAD.left} y1={zeroY} x2={W - PAD.right} y2={zeroY} stroke={CHART.axis} strokeWidth={1} />
        <text x={W - PAD.right - 4} y={PAD.top + 10} textAnchor="end" fontSize={10} fill={CHART.loss} fontFamily={CHART.font}>{copy("ds.delta.slower")}</text>
        <text x={W - PAD.right - 4} y={PAD.top + cH - 4} textAnchor="end" fontSize={10} fill={CHART.gain} fontFamily={CHART.font}>{copy("ds.delta.faster")}</text>

        {worstDelta > 0 && inView(worstF) && (() => {
          const wx = toX(worstF);
          const anchor = wx > PAD.left + cW * 0.8 ? "end" : wx < PAD.left + cW * 0.2 ? "start" : "middle";
          return (
            <g>
              <line x1={wx} y1={PAD.top} x2={wx} y2={PAD.top + cH} stroke={CHART.loss} strokeOpacity={0.5} strokeDasharray="3 3" />
              <text x={wx + (anchor === "start" ? 4 : anchor === "end" ? -4 : 0)} y={PAD.top + 10} textAnchor={anchor} fontSize={10} fill={CHART.loss} fontFamily={CHART.font}>
                {copy("ds.delta.maxLoss")} {fmtS(worstDelta, 3)}{copy("ui.106")}
              </text>
            </g>
          );
        })()}

        {cur && cursor !== null && (
          <>
            <line x1={toX(cursor)} y1={PAD.top} x2={toX(cursor)} y2={PAD.top + cH} stroke={CHART.cursor} strokeOpacity={0.55} />
            <circle cx={toX(cursor)} cy={toY(cur.value)} r={3.5} fill={cur.value > 0 ? CHART.loss : CHART.gain} stroke={CHART.bg} strokeWidth={1.5} />
          </>
        )}
      </svg>

      {cur && cursor !== null && (
        <div role="status" className="pointer-events-none absolute top-1 z-10 rounded-md border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 font-mono text-xs shadow-overlay"
          style={{ left: (cursor - view.start) / span > 0.7 ? "auto" : `${(toX(cursor) / W) * 100 + 1}%`, right: (cursor - view.start) / span > 0.7 ? "8px" : "auto" }}>
          <div className="text-2xs text-zinc-400">{totalDistM > 0 ? fmtDist(cursor * totalDistM, copy) : `${(cursor * 100).toFixed(1)}%`}</div>
          <div className="font-semibold" style={{ color: cur.value > 0 ? CHART.loss : CHART.gain }}>{fmtS(cur.value, 3)}{copy(" с")}</div>
          <div className="text-2xs text-zinc-400">{copy(cur.value > 0 ? "ds.delta.losing" : "ds.delta.gaining")}</div>
        </div>
      )}
    </div>
  );
}
