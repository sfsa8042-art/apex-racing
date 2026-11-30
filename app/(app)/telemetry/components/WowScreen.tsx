"use client";
import { useCopy } from "../../../../shared/i18n/react";

import { useState } from "react";
import { useDialog } from "@/lib/hooks/useDialog";
import { ArrowRight, BookOpen, TrendingDown, TrendingUp, Zap, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WowSummary, DriverProfile, LevelProgress, DriverRank } from "@/types/extended";
import { LevelBadge } from "@/components/ui/LevelBadge";
import { RankCard } from "@/components/ui/RankCard";
import { StyleIcon } from "@/lib/ui/icons";

interface WowScreenProps {
  summary:       WowSummary;
  onDismiss:     () => void;
  lapTimeStr:    string;
  levelProgress?: LevelProgress | null;
  driverRank?:    DriverRank | null;
  xpEarned?:      number;
}

function ScoreRing({ score }: { score: number }) {
  const copy = useCopy();
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (score / 100) * circumference;
  const color = score >= 70 ? "#34d399" : score >= 50 ? "#fbbf24" : "#f87171";

  return (
    <div className="relative w-24 h-24 flex items-center justify-center">
      <svg width="96" height="96" className="-rotate-90" aria-hidden="true">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#242429" strokeWidth="6" />
        <circle cx="48" cy="48" r={radius} fill="none" stroke={color} strokeWidth="6"
          strokeDasharray={circumference} strokeDashoffset={offset}
          strokeLinecap="round" style={{ transition: "stroke-dashoffset 0.6s cubic-bezier(0.22,1,0.36,1)" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-semibold font-mono tabular-nums text-zinc-50">{copy(score)}</span>
        <span className="text-2xs text-zinc-500 font-mono -mt-0.5">{copy("ui.156")}</span>
      </div>
    </div>
  );
}

function ProfileBadge({ profile }: { profile: DriverProfile }) {
  const copy = useCopy();
  const colors: Record<string, string> = {
    aggressive:   "border-red-400/30 bg-red-400/8 text-red-400",
    smooth:       "border-lime-400/30 bg-lime-400/8 text-lime-400",
    inconsistent: "border-yellow-400/30 bg-yellow-400/8 text-yellow-400",
    developing:   "border-blue-400/30 bg-blue-400/8 text-blue-400",
  };
  return (
    <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-mono", colors[profile.style])}>
      <StyleIcon style={profile.style} size={13} />
      <span>{copy(profile.styleLabel)}</span>
    </div>
  );
}

function IssuePill({ issue, idx }: { issue: WowSummary["topThreeIssues"][number]; idx: number }) {
  const copy = useCopy();
  const accents = ["bg-red-400", "bg-amber-400", "bg-zinc-500"];
  return (
    <div className="relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 pl-4">
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-0.5", accents[idx] ?? accents[2])} />
      <div className="flex items-start justify-between gap-2 mb-1">
        <div>
          <span className="text-2xs font-mono text-zinc-400">{copy(issue.segmentLabel)}</span>
          <p className="text-sm font-medium leading-snug text-zinc-100">{copy(issue.descriptionShort)}</p>
        </div>
        <span className="text-sm font-mono font-semibold tabular-nums shrink-0 text-zinc-200">{copy(issue.metricRu ?? `−${issue.lossS.toFixed(3)}с`)}</span>
      </div>
      {issue.academyLink && (
        <a href={issue.academyLink}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-lime-400 hover:text-lime-300 transition-colors mt-1.5">
          <BookOpen size={13} aria-hidden="true" />
          {copy(issue.academyTitle ?? "Разобрать")} →
        </a>
      )}
    </div>
  );
}

export function WowScreen({ summary, onDismiss, lapTimeStr, levelProgress, driverRank, xpEarned }: WowScreenProps) {
  const copy = useCopy();
  const [showDetails, setShowDetails] = useState(false);
  const panelRef = useDialog<HTMLDivElement>(true, onDismiss);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-zinc-950/85 backdrop-blur-sm p-4" style={{animation:"fadeIn 0.2s cubic-bezier(0.2,0,0,1) both"}}
      onMouseDown={e => { if (e.target === e.currentTarget) onDismiss(); }}>
      <div ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="wow-title" tabIndex={-1}
        className="my-auto w-full max-w-xl overflow-hidden rounded-2xl border border-zinc-700 bg-zinc-900 shadow-overlay focus:outline-none" style={{animation:"modalIn 0.24s cubic-bezier(0.22,1,0.36,1) both"}}>

        {/* Header strip */}
        <div className="px-6 pt-6 pb-4 border-b border-zinc-800">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <p className="text-2xs font-mono uppercase tracking-[0.06em] text-zinc-500 mb-2">{copy("ui.159")}</p>
              <h2 id="wow-title" className="font-display text-2xl font-semibold tracking-tight text-zinc-50 leading-tight">{copy(summary.headline)}</h2>
              <p className="text-sm text-zinc-400 mt-1">{copy(summary.subheadline)}</p>
            </div>
            <div className="flex flex-col items-end gap-2">
            <ScoreRing score={summary.overallScore} />
            {xpEarned && xpEarned > 0 && (
              <div className="flex items-center gap-1 rounded-md border border-zinc-700 px-2 py-0.5 font-mono text-2xs text-zinc-300">
                <Zap size={11} className="text-lime-400" aria-hidden="true" />+{copy(xpEarned)} {copy(" XP")}</div>
            )}
          </div>
          </div>

          {/* Key numbers strip */}
          <div className="flex items-center gap-5 mt-4 flex-wrap">
            <div>
              <p className="apex-label">{copy("ui.160")}</p>
              <p className="text-xl font-mono tabular-nums font-semibold text-zinc-50">{copy(lapTimeStr)}</p>
            </div>
            {summary.hasReference ? (
              <>
                <div>
                  <p className="apex-label">{copy("ui.161")}</p>
                  <p className={cn("text-xl font-mono tabular font-semibold flex items-center gap-1",
                    summary.totalLossS > 0.05 ? "text-red-300" : "text-teal-300")}>
                    {summary.totalLossS > 0.05
                      ? <><TrendingDown size={16} /> +{copy(summary.totalLossSFormatted)}{copy("ui.106")}</>
                      : <><TrendingUp size={16} /> {copy(" Впереди!")}</>
                    }
                  </p>
                </div>
                <div>
                  <p className="apex-label">{copy("ui.163")}</p>
                  <p className="text-xl font-mono tabular-nums font-semibold text-zinc-50">
                    −{copy(summary.potentialGainS.toFixed(3))}{copy("ui.106")}</p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <p className="apex-label">{copy("ui.164")}</p>
                  <p className="text-xl font-mono tabular-nums font-semibold text-zinc-50">
                    {copy(summary.smoothnessScore ?? "—")}<span className="text-sm text-zinc-500">/100</span>
                  </p>
                </div>
                <div>
                  <p className="apex-label">{copy("ui.165")}</p>
                  <p className="text-xl font-mono tabular-nums font-semibold text-zinc-50">
                    {copy(summary.issuesCount ?? 0)}
                  </p>
                </div>
              </>
            )}
            <div className="ml-auto">
              <ProfileBadge profile={summary.profile} />
            </div>
          </div>
        </div>

        {/* Main: top issues */}
        <div className="px-6 py-4 space-y-2">
          <p className="text-xs font-medium text-zinc-400 mb-3 flex items-center gap-2">
            <TrendingDown size={14} className="text-zinc-400" aria-hidden="true" />
            {copy(summary.hasReference ? "Где теряешь время" : "На что обратить внимание")}
          </p>
          {summary.topThreeIssues.map((issue, i) => (
            <IssuePill key={i} issue={issue} idx={i} />
          ))}
        </div>

        {/* Good areas */}
        {summary.goodAreas.length > 0 && (
          <div className="px-6 pb-2">
            <div className="rounded-lg border border-success/20 bg-success/[0.05] px-3 py-2">
              <p className="text-xs text-emerald-300 font-medium mb-1">
                {copy("✓ Хорошо получается: ")}{copy(summary.goodAreas.join(" и "))}
              </p>
              <p className="text-[11px] text-zinc-400">{copy(summary.profile.styleDescription)}</p>
            </div>
          </div>
        )}

        {/* Expandable profile detail */}
        <button type="button" aria-expanded={showDetails} onClick={() => setShowDetails((v) => !v)}
          className="w-full flex items-center justify-between px-6 py-3 border-t border-zinc-800 text-xs text-zinc-400 hover:text-zinc-100 transition-colors">
          <span>{copy("ui.170")}</span>
          {showDetails ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </button>

        {showDetails && (
          <div className="px-6 pb-4 animate-slide-up">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Уверенность в торможении", value: summary.profile.brakeConfidence },
                { label: "Контроль газа",  value: summary.profile.throttleControl },
                { label: "Скорость в поворотах",      value: summary.profile.cornerSpeed },
                { label: "Стабильность",       value: summary.profile.consistency },
              ].map(({ label, value }) => (
                <div key={label} className="bg-zinc-800 rounded-lg p-2.5">
                  <p className="text-2xs font-mono text-zinc-500 mb-1">{copy(label)}</p>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 bg-zinc-700 rounded-full overflow-hidden">
                      <div className={cn("h-full rounded-full",
                        value >= 70 ? "bg-emerald-400" : value >= 50 ? "bg-amber-400" : "bg-red-400"
                      )} style={{ width: `${value}%` }} />
                    </div>
                    <span className="text-xs font-mono tabular text-zinc-300 w-6 text-right">{copy(value)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Motivational footer + CTA */}
        <div className="px-6 pb-6 pt-2 border-t border-zinc-800">
          <p className="text-xs text-zinc-500 mb-4 leading-relaxed">{copy(summary.motivationalLine)}</p>
          <div className="flex gap-2">
            <button type="button" onClick={onDismiss} data-autofocus data-testid="wow-dismiss"
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-lime-400 text-sm font-semibold text-zinc-950 transition-colors hover:bg-lime-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-900">
              {copy("ui.175")}<ArrowRight size={15} aria-hidden="true" />
            </button>
            <a href="/academy"
              className="flex h-11 items-center gap-1.5 rounded-lg border border-zinc-700 px-4 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-600 hover:bg-zinc-800">
              {copy("ui.176")}</a>
          </div>
        </div>
      </div>
    </div>
  );
}
