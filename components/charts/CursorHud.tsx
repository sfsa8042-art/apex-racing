"use client";
import { useCopy } from "../../shared/i18n/react";

/**
 * CursorHud — Coach Dave-style live values at cursor position.
 * Shows BIG comparison numbers: user vs ref at current point in lap.
 */

import { cn } from "@/lib/utils";
import type { ParsedLap, TelemetryRow } from "@/types/telemetry";
import { lapFractions, valueAt as interp } from "@/lib/telemetry/display";

interface CursorHudProps {
  userLap:        ParsedLap | null;
  refLap?:        ParsedLap | null;
  cursorProgress: number | null;
}

/**
 * Values at a lap fraction, measured by recorded lap distance (the same source as the
 * charts): continuous channels interpolated between the neighbouring samples, gear and
 * position taken from the preceding recorded sample.
 */
function valueAt(rows: TelemetryRow[], progress: number): TelemetryRow | null {
  if (!rows.length) return null;
  const x = lapFractions(rows);
  const at = (k: "speed" | "throttle" | "brake") => interp(x, rows.map(r => r[k]), progress);
  const s = interp(x, rows.map(r => r.speed), progress);
  if (!s) return null;
  const prev = rows[s.before];
  const total = rows[rows.length - 1].lapDist ?? 0;
  return { ...prev, speed: s.value, throttle: at("throttle")!.value, brake: at("brake")!.value, lapDist: progress * total };
}

function Metric({
  label, userVal, refVal, unit, accent = "lime",
}: {
  label: string; userVal: number; refVal?: number; unit: string;
  accent?: "lime" | "green" | "red" | "yellow" | "blue";
}) {
  const copy = useCopy();
  const colors = {
    lime: "text-zinc-100", green: "text-green-400", red: "text-red-400",
    yellow: "text-zinc-200", blue: "text-blue-400",
  };
  const diff = refVal != null ? userVal - refVal : null;
  const hasDelta = diff != null && Math.abs(diff) > 0.5;
  const isPositive = (diff ?? 0) > 0;
  const isMore = (label === "СКОР" || label === "ГАЗ") ? isPositive : !isPositive;

  return (
    <div className="flex flex-col px-3 py-1.5 border-r border-zinc-800/40 last:border-r-0 min-w-[78px]">
      <p className="text-2xs font-mono text-zinc-500 uppercase tracking-[0.06em] leading-none mb-0.5">
        {copy(label)}
      </p>
      <div className="flex items-baseline gap-1.5">
        <span className={cn("font-mono font-bold tabular-nums leading-none text-base", colors[accent])}>
          {copy(Math.round(userVal))}
        </span>
        <span className="text-2xs font-mono text-zinc-500">{copy(unit)}</span>
      </div>
      {refVal != null && (
        <div className="flex items-baseline gap-1 mt-0.5">
          <span className="text-2xs font-mono tabular-nums text-zinc-500">
            {copy("ref ")}{copy(Math.round(refVal))}
          </span>
          {hasDelta && (
            <span className={cn("text-2xs font-mono font-bold tabular-nums",
              isMore ? "text-teal-300" : "text-red-300")}>
              {copy(diff > 0 ? "+" : "")}{copy(Math.round(diff))}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function CursorHud({ userLap, refLap, cursorProgress }: CursorHudProps) {
  const copy = useCopy();
  if (!userLap || cursorProgress == null) return null;

  const userRow = valueAt(userLap.rows, cursorProgress);
  const refRow  = refLap ? valueAt(refLap.rows, cursorProgress) : null;
  if (!userRow) return null;

  const distM = userRow.lapDist ?? 0;
  const distPct = (cursorProgress * 100).toFixed(1);

  return (
    <div className="flex items-stretch shrink-0 border-b border-zinc-800 bg-zinc-950/95 shadow-overlay backdrop-blur-md overflow-x-auto" aria-hidden="true">
      {/* Position indicator */}
      <div className="flex flex-col px-4 py-1.5 border-r border-zinc-800/60 min-w-[110px]">
        <p className="text-2xs font-mono text-zinc-500 uppercase tracking-[0.06em] leading-none mb-0.5">
          {copy("ui.470")}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono font-bold tabular-nums leading-none text-base text-zinc-200">
            {copy(Math.round(distM))}
          </span>
          <span className="text-2xs font-mono text-zinc-500">{copy("ui.460")}</span>
        </div>
        <span className="text-2xs font-mono text-zinc-500 mt-0.5">{copy(distPct)}{copy("ui.471")}</span>
      </div>

      <Metric label={copy("ui.467")} userVal={userRow.speed} refVal={refRow?.speed} unit="km/h" accent="lime"/>
      <Metric label={copy("ui.468")}  userVal={userRow.throttle} refVal={refRow?.throttle} unit="%" accent="green"/>
      <Metric label={copy("ui.472")} userVal={userRow.brake} refVal={refRow?.brake} unit="%" accent="red"/>

      <div className="flex flex-col px-3 py-1.5 border-r border-zinc-800/40 min-w-[60px]">
        <p className="text-2xs font-mono text-zinc-500 uppercase tracking-[0.06em] leading-none mb-0.5">
          {copy("ui.473")}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono font-bold tabular-nums leading-none text-base text-yellow-400">
            {copy(userRow.gear < 0 ? "R" : userRow.gear === 0 ? "N" : userRow.gear)}
          </span>
        </div>
        {refRow && refRow.gear !== userRow.gear && (
          <span className="text-2xs font-mono text-zinc-500 mt-0.5">
            {copy("ref ")}{copy(refRow.gear < 0 ? "R" : refRow.gear === 0 ? "N" : refRow.gear)}
          </span>
        )}
      </div>

      {userRow.steerAngle !== undefined && (
        <Metric
          label={copy("ui.474")}
          userVal={Math.abs(userRow.steerAngle)}
          refVal={refRow?.steerAngle !== undefined ? Math.abs(refRow.steerAngle) : undefined}
          unit="°"
          accent="blue"
        />
      )}

      <div className="flex-1 flex items-center justify-end px-4 gap-1.5">
        <span className="text-2xs font-mono text-zinc-500 uppercase tracking-wider">{copy("ui.475")}</span>
      </div>
    </div>
  );
}
