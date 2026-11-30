"use client";
import { useCopy } from "@/context/LanguageContext";

/** Chapter marker: numbered, engineering-document voice shared by every landing section. */
export function Chapter({ index, label, center = false }: { index: number; label: string; center?: boolean }) {
  const copy = useCopy();
  return (
    <p className={`mb-5 flex items-center gap-3 font-mono text-xs ${center ? "justify-center" : ""}`}>
      <span className="text-lime-400">{String(index).padStart(2, "0")}</span>
      <span aria-hidden="true" className="h-px w-8 bg-zinc-700" />
      <span className="uppercase tracking-[0.08em] text-zinc-400">{copy(label)}</span>
    </p>
  );
}
