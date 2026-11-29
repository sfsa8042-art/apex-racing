"use client";
import { useCopy } from "../../shared/i18n/react";

import { useState, useCallback, useMemo } from "react";
import type { DeltaResult } from "@/types/telemetry";
import { useElementWidth } from "@/lib/hooks/useElementWidth";
import { CHART } from "@/lib/ui/chartTheme";

interface DeltaChartProps {
  delta: DeltaResult;
  totalDistM: number;
  height?: number;
  className?: string;
  highlightSegment?: { startDist: number; endDist: number } | null;
}

const PAD = { top: 10, right: 12, bottom: 22, left: 44 };
const fmtS = (v: number, d = 2) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(d);

/**
 * Cumulative time delta vs reference. Encoding never relies on hue alone:
 * loss = above zero, "+" sign, warm red; gain = below zero, "−" sign, teal.
 */
export function DeltaChart({ delta, totalDistM, height = 160, className, highlightSegment }: DeltaChartProps) {
  const copy = useCopy();
  const [wrapRef, width] = useElementWidth<HTMLDivElement>(800);
  const [cursorIdx, setCursorIdx] = useState<number | null>(null);

  const W = Math.max(280, width);
  const cW = W - PAD.left - PAD.right; const cH = height - PAD.top - PAD.bottom;
  const raw = delta.cumulativeDeltaS;
  const pts = raw.length;

  const geom = useMemo(() => {
    if (pts === 0) return null;
    const minV = Math.min(...raw, -0.05);
    const maxV = Math.max(...raw, 0.05);
    const rangeV = maxV - minV;
    const toX = (i: number) => PAD.left + (i / Math.max(1, pts - 1)) * cW;
    const toY = (v: number) => PAD.top + cH - ((v - minV) / rangeV) * cH;
    const zeroY = toY(0);
    const line = raw.map((v, i) => `${i ? "L" : "M"}${toX(i).toFixed(1)} ${toY(v).toFixed(1)}`).join("");
    const area = `${line}L${toX(pts - 1).toFixed(1)} ${zeroY.toFixed(1)}L${toX(0).toFixed(1)} ${zeroY.toFixed(1)}Z`;
    const raw10 = (maxV - minV) / 3;
    const mag = Math.pow(10, Math.floor(Math.log10(raw10)));
    const step = [1, 2, 2.5, 5, 10].map(n => n * mag).find(s => s >= raw10) ?? 10 * mag;
    const ticks: number[] = [];
    for (let v = Math.ceil(minV / step) * step; v <= maxV + 1e-9; v += step) ticks.push(+v.toFixed(6));
    return { minV, maxV, toX, toY, zeroY, line, area, ticks };
  }, [raw, pts, cW, cH]);

  const handlePointer = useCallback((e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W - PAD.left;
    setCursorIdx(Math.min(pts - 1, Math.max(0, Math.round((relX / cW) * (pts - 1)))));
  }, [W, cW, pts]);

  if (!geom) {
    return (
      <div className={className} style={{ height }}>
        <div className="flex h-full items-center justify-center text-xs text-zinc-500">{copy("ui.476")}</div>
      </div>
    );
  }

  const { toX, toY, zeroY, line, area, ticks } = geom;
  const worstDelta = raw[delta.worstIdx] ?? 0;
  const id = "dc";

  return (
    <div ref={wrapRef} className={className} style={{ position: "relative" }}>
      <svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height}
        className="block cursor-crosshair touch-pan-y select-none"
        onPointerMove={handlePointer} onPointerDown={handlePointer}
        onPointerLeave={e => { if (e.pointerType === "mouse") setCursorIdx(null); }}
        aria-label={`${copy("ui.477")}. ${copy("ds.delta.summary")}`} role="img">
        <defs>
          <clipPath id={`${id}-above`}><rect x={PAD.left} y={PAD.top} width={cW} height={Math.max(0, zeroY - PAD.top)} /></clipPath>
          <clipPath id={`${id}-below`}><rect x={PAD.left} y={zeroY} width={cW} height={Math.max(0, PAD.top + cH - zeroY)} /></clipPath>
        </defs>

        {ticks.map(v => {
          const y = toY(v);
          return (
            <g key={v}>
              {v !== 0 && <line x1={PAD.left} y1={y} x2={W - PAD.right} y2={y} stroke={CHART.grid} strokeWidth={1} />}
              <text x={PAD.left - 6} y={y + 3.5} textAnchor="end" fontSize={10} fill={v === 0 ? CHART.axisStrong : CHART.axis} fontFamily={CHART.font}>
                {fmtS(v)}
              </text>
            </g>
          );
        })}

        {[0, 0.25, 0.5, 0.75, 1].map(frac => {
          const x = PAD.left + frac * cW;
          return (
            <g key={frac}>
              <line x1={x} y1={PAD.top} x2={x} y2={PAD.top + cH} stroke={CHART.grid} strokeWidth={1} strokeDasharray="2 4" />
              <text x={x} y={height - 6} textAnchor={frac === 0 ? "start" : frac === 1 ? "end" : "middle"} fontSize={10} fill={CHART.axis} fontFamily={CHART.font}>
                {((frac * totalDistM) / 1000).toFixed(2)}{copy(" км")}
              </text>
            </g>
          );
        })}

        {highlightSegment && totalDistM > 0 && (() => {
          const x1 = PAD.left + (highlightSegment.startDist / totalDistM) * cW;
          const x2 = PAD.left + (highlightSegment.endDist / totalDistM) * cW;
          return <rect x={x1} y={PAD.top} width={Math.max(2, x2 - x1)} height={cH} fill={CHART.warning} fillOpacity={0.08} stroke={CHART.warning} strokeOpacity={0.4} />;
        })()}

        <g clipPath={`url(#${id}-above)`}>
          <path d={area} fill={CHART.loss} fillOpacity={0.12} />
          <path d={line} fill="none" stroke={CHART.loss} strokeWidth={1.75} strokeLinejoin="round" />
        </g>
        <g clipPath={`url(#${id}-below)`}>
          <path d={area} fill={CHART.gain} fillOpacity={0.12} />
          <path d={line} fill="none" stroke={CHART.gain} strokeWidth={1.75} strokeLinejoin="round" />
        </g>

        <line x1={PAD.left} y1={zeroY} x2={W - PAD.right} y2={zeroY} stroke={CHART.axis} strokeWidth={1} />
        <text x={W - PAD.right - 4} y={PAD.top + 10} textAnchor="end" fontSize={10} fill={CHART.loss} fontFamily={CHART.font}>{copy("ds.delta.slower")}</text>
        <text x={W - PAD.right - 4} y={PAD.top + cH - 4} textAnchor="end" fontSize={10} fill={CHART.gain} fontFamily={CHART.font}>{copy("ds.delta.faster")}</text>

        {worstDelta > 0 && (() => {
          const wx = toX(delta.worstIdx);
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

        {cursorIdx !== null && (
          <>
            <line x1={toX(cursorIdx)} y1={PAD.top} x2={toX(cursorIdx)} y2={PAD.top + cH} stroke={CHART.cursor} strokeOpacity={0.55} strokeWidth={1} />
            <circle cx={toX(cursorIdx)} cy={toY(raw[cursorIdx])} r={3.5}
              fill={raw[cursorIdx] > 0 ? CHART.loss : CHART.gain} stroke={CHART.bg} strokeWidth={1.5} />
          </>
        )}
      </svg>

      {cursorIdx !== null && (
        <div role="status" className="pointer-events-none absolute top-1 z-10 rounded-md border border-zinc-700 bg-zinc-900/95 px-2.5 py-1.5 font-mono text-xs shadow-overlay"
          style={{ left: cursorIdx > pts * 0.7 ? "auto" : `${(toX(cursorIdx) / W) * 100 + 1}%`, right: cursorIdx > pts * 0.7 ? "8px" : "auto" }}>
          <div className="text-2xs text-zinc-400">{Math.round(delta.distanceM[cursorIdx] ?? 0)}{copy(" м")}</div>
          <div className="font-semibold" style={{ color: raw[cursorIdx] > 0 ? CHART.loss : CHART.gain }}>
            {fmtS(raw[cursorIdx], 3)}{copy(" с")}
          </div>
          <div className="text-2xs text-zinc-400">{copy(raw[cursorIdx] > 0 ? "ds.delta.losing" : "ds.delta.gaining")}</div>
        </div>
      )}
    </div>
  );
}
