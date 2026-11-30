"use client";
import { useCopy } from "../../shared/i18n/react";

/**
 * DiagnosticsPanel — honest, reference-free technique findings.
 * Replaces the old "insights" that were derived from a fabricated reference.
 * Every item is an objectively measured fact with concrete advice — no made-up
 * time deltas.
 */

import { cn } from "@/lib/utils";
import { AlertTriangle, AlertCircle, Info, CheckCircle2, Gauge } from "lucide-react";
import type { DiagnosticsReport, Diagnostic } from "@/types/telemetry";

const SEV: Record<Diagnostic["severity"], { color: string; icon: typeof AlertTriangle; label: string }> = {
  high:   { color: "#f87171", icon: AlertTriangle, label: "ds.sev.high" },
  medium: { color: "#fbbf24", icon: AlertCircle,   label: "ds.sev.medium" },
  low:    { color: "#a9a9b2", icon: Info,          label: "ds.sev.low" },
};

const CAT_RU: Record<Diagnostic["category"], string> = {
  throttle: "Газ", brake: "Тормоз", steering: "Руль", traction: "Тяга",
};

function StatChip({ label, value, tone = "neutral" }: { label: string; value: string; tone?: "neutral" | "warn" | "good" }) {
  const copy = useCopy();
  return (
    <div className="flex-1 bg-zinc-950 px-3 py-2.5">
      <p className="apex-label mb-1">{copy(label)}</p>
      <p className="flex items-center gap-1.5">
        <span className="apex-value text-base">{copy(value)}</span>
        {tone === "warn" && <AlertCircle size={13} className="text-amber-400" aria-hidden="true" />}
      </p>
    </div>
  );
}

export function DiagnosticsPanel({ report }: { report?: DiagnosticsReport }) {
  const copy = useCopy();
  if (!report || !report.hasData) {
    return (
      <div className="px-4 py-12 text-center text-sm text-zinc-400">{copy("ui.487")}</div>
    );
  }

  const { diagnostics } = report;

  return (
    <div>
      {/* Honest summary header */}
      <div className="px-4 py-4 border-b border-line space-y-3">
        <div className="flex items-center gap-2">
          <Gauge size={15} className="text-zinc-400" aria-hidden="true" />
          <p className="text-sm font-semibold text-zinc-100">{copy("ui.488")}</p>
          <span className="ml-auto text-xs font-mono text-zinc-400">
            {copy(diagnostics.length === 0 ? "чисто" : `${diagnostics.length} замечаний`)}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-zinc-800 bg-zinc-800">
          <StatChip label={copy("ui.491")} value={`${report.coastingTotalS.toFixed(1)}с`} tone={report.coastingTotalS > 0.8 ? "warn" : "good"} />
          <StatChip label={copy("ui.493")} value={`${report.overlapTotalS.toFixed(1)}с`} tone={report.overlapTotalS > 0.5 ? "warn" : "good"} />
          <StatChip label={copy("ui.494")} value={`${report.brakeStabs}`} tone={report.brakeStabs > 0 ? "warn" : "good"} />
          <StatChip label={copy("ui.164")} value={`${report.smoothnessScore}`} tone={report.smoothnessScore >= 80 ? "good" : "warn"} />
        </div>
        <p className="text-[13px] text-zinc-400 leading-relaxed">{copy(report.summaryRu)}</p>
        <p className="text-2xs text-zinc-500">{copy("ds.f.observed")}</p>
      </div>

      {/* Findings */}
      {diagnostics.length === 0 ? (
        <div className="flex flex-col items-center py-12 text-center px-4 space-y-3">
          <CheckCircle2 size={24} className="text-success" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-zinc-200">{copy("ui.495")}</p>
            <p className="text-xs text-zinc-400 mt-1">{copy("ui.496")}</p>
          </div>
        </div>
      ) : (
        <div>
          {diagnostics.map((d, index) => {
            const s = SEV[d.severity];
            const Icon = s.icon;
            return (
              <details key={d.id} open={index === 0} className="group border-b border-line last:border-0">
                <summary className="flex cursor-pointer list-none items-start gap-3 px-4 py-3.5 hover:bg-surface-1">
                  <Icon size={16} className="mt-0.5 shrink-0" style={{ color: s.color }} aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="text-sm font-medium text-zinc-100">{copy(d.titleRu)}</span>
                      {d.corner && <span className="font-mono text-xs text-zinc-400">{copy(d.corner)}</span>}
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 text-2xs text-zinc-500">
                      <span style={{ color: s.color }}>{copy(s.label)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{copy(CAT_RU[d.category])}</span>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-zinc-200">{copy(d.metricRu)}</span>
                </summary>
                <dl className="space-y-3 px-4 pb-4 pl-11">
                  <div>
                    <dt className="apex-label">{copy("ds.f.meaning")}</dt>
                    <dd className="mt-1 text-[13px] leading-relaxed text-zinc-300">{copy(d.descriptionRu)}</dd>
                  </div>
                  <div className="rounded-lg border border-lime-400/15 bg-lime-400/[0.04] px-3 py-2.5">
                    <dt className="apex-label text-lime-400/90">{copy("ds.f.practice")}</dt>
                    <dd className="mt-1 text-[13px] leading-relaxed text-zinc-200">{copy(d.adviceRu)}</dd>
                  </div>
                </dl>
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}
