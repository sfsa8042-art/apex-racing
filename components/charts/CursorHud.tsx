"use client";
import { useCopy } from "../../shared/i18n/react";

/**
 * CursorHud — live values at the shared cursor (user vs reference).
 * Rendered in a dedicated, fixed-height row of the workspace: it is always present
 * (placeholders when no cursor is set), so hovering never changes layout and the
 * strip never overlaps the track map.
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
  label: string; userVal: number | null; refVal?: number; unit: string;
  accent?: "lime" | "green" | "red" | "yellow" | "blue";
}) {
  const copy = useCopy();
  const colors = {
    lime: "text-zinc-100", green: "text-green-400", red: "text-red-400",
    yellow: "text-zinc-200", blue: "text-blue-400",
  };
  const diff = refVal != null && userVal != null ? userVal - refVal : null;
  const hasDelta = diff != null && Math.abs(diff) > 0.5;
  const isPositive = (diff ?? 0) > 0;
  const isMore = (label === "СКОР" || label === "ГАЗ") ? isPositive : !isPositive;

  return (
    <div className="flex flex-col justify-center px-3 border-r border-zinc-800/40 last:border-r-0 min-w-[78px]">
      <p className="text-2xs font-mono text-zinc-500 uppercase tracking-[0.06em] leading-none mb-0.5">
        {copy(label)}
      </p>
      <div className="flex items-baseline gap-1.5">
        <span className={cn("font-mono font-bold tabular-nums leading-none text-base", colors[accent])}>
          {userVal == null ? "—" : copy(Math.round(userVal))}
        </span>
        <span className="text-2xs font-mono text-zinc-500">{copy(unit)}</span>
      </div>
      {refVal != null && diff != null && (
        <div className="flex items-baseline gap-1 mt-0.5">
          <span className="text-2xs font-mono tabular-nums text-zinc-500">
            {copy("ref ")}{copy(Math.round(refVal))}
          </span>
          {hasDelta && (
            <span className={cn("text-2xs font-mono font-bold tabular-nums",
              isMore ? "text-teal-300" : "text-red-300")}>
              {copy(diff! > 0 ? "+" : "")}{copy(Math.round(diff!))}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function CursorHud({ userLap, refLap, cursorProgress }: CursorHudProps) {
  const copy = useCopy();
  const userRow = userLap && cursorProgress != null ? valueAt(userLap.rows, cursorProgress) : null;
  const refRow  = refLap && cursorProgress != null ? valueAt(refLap.rows, cursorProgress) : null;
  const hasSteer = !!userLap?.rows.some(r => r.steerAngle !== undefined);
  const active = !!userRow;
  const gearTxt = (g: number) => (g < 0 ? "R" : g === 0 ? "N" : String(g));

  return (
    // Fixed height: identical with and without a cursor, with and without a reference lap.
    <div data-testid="cursor-strip" data-active={active || undefined}
      className="flex h-14 items-stretch overflow-x-auto overflow-y-hidden bg-zinc-950" aria-hidden="true">
      <div className="flex min-w-[110px] flex-col justify-center border-r border-zinc-800/60 px-4">
        <p className="mb-0.5 font-mono text-2xs uppercase leading-none tracking-[0.06em] text-zinc-500">{copy("ui.470")}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-base font-bold leading-none tabular-nums text-zinc-200">{userRow ? copy(Math.round(userRow.lapDist ?? 0)) : "—"}</span>
          <span className="font-mono text-2xs text-zinc-500">{copy("ui.460")}</span>
        </div>
        {userRow && <span className="mt-0.5 font-mono text-2xs text-zinc-500">{copy((cursorProgress! * 100).toFixed(1))}{copy("ui.471")}</span>}
      </div>

      <Metric label={copy("ui.467")} userVal={userRow?.speed ?? null} refVal={refRow?.speed} unit="km/h" accent="lime"/>
      <Metric label={copy("ui.468")} userVal={userRow?.throttle ?? null} refVal={refRow?.throttle} unit="%" accent="green"/>
      <Metric label={copy("ui.472")} userVal={userRow?.brake ?? null} refVal={refRow?.brake} unit="%" accent="red"/>

      <div className="flex min-w-[60px] flex-col justify-center border-r border-zinc-800/40 px-3">
        <p className="mb-0.5 font-mono text-2xs uppercase leading-none tracking-[0.06em] text-zinc-500">{copy("ui.473")}</p>
        <span className="font-mono text-base font-bold leading-none tabular-nums text-yellow-400">{userRow ? copy(gearTxt(userRow.gear)) : "—"}</span>
        {userRow && refRow && refRow.gear !== userRow.gear && (
          <span className="mt-0.5 font-mono text-2xs text-zinc-500">{copy("ref ")}{copy(gearTxt(refRow.gear))}</span>
        )}
      </div>

      {hasSteer && (
        <Metric label={copy("ui.474")}
          userVal={userRow?.steerAngle !== undefined && userRow ? Math.abs(userRow.steerAngle) : null}
          refVal={refRow?.steerAngle !== undefined ? Math.abs(refRow.steerAngle) : undefined}
          unit="°" accent="blue"/>
      )}

      <div className="flex flex-1 items-center justify-end gap-1.5 whitespace-nowrap px-4">
        <span className="font-mono text-2xs uppercase tracking-wider text-zinc-500">{copy(active ? "ui.475" : "ds.hud.idle")}</span>
      </div>
    </div>
  );
}
