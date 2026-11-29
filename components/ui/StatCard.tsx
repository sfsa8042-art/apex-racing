"use client";
import { useCopy } from "../../shared/i18n/react";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string | number;
  subValue?: string;
  icon?: LucideIcon;
  trend?: "up" | "down" | "neutral";
  trendValue?: string;
  accentColor?: string;
  className?: string;
}

export function StatCard({
  label, value, subValue, icon: Icon, trend, trendValue, accentColor = "text-zinc-50", className,
}: StatCardProps) {
  const copy = useCopy();
  const trendColors = {
    up: "text-success",
    down: "text-danger",
    neutral: "text-zinc-500",
  };

  return (
    <div
      className={cn(
        "rounded-xl bg-surface-1 border border-line p-4 flex flex-col gap-3",
        className
      )}
    >
      <div className="flex items-center justify-between">
        <p className="apex-label">{copy(label)}</p>
        {Icon && (
          <div className="w-7 h-7 rounded-md bg-surface-3 flex items-center justify-center">
            <Icon size={14} className="text-zinc-400" aria-hidden="true" />
          </div>
        )}
      </div>
      <div>
        <p className={cn("apex-value text-2xl", accentColor)}>{copy(value)}</p>
        {subValue && <p className="text-xs text-zinc-500 mt-0.5">{copy(subValue)}</p>}
      </div>
      {trend && trendValue && (
        <p className={cn("text-xs font-mono", trendColors[trend])}>
          {copy(trend === "up" ? "↑" : trend === "down" ? "↓" : "→")} {copy(trendValue)}
        </p>
      )}
    </div>
  );
}
