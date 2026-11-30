import { cn } from "@/lib/utils";

/**
 * APEX wordmark. One implementation for every surface (landing, app shell,
 * download, footer). The mark is a chevron "apex" cut into a lime tile.
 */
export function BrandMark({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" className={cn("shrink-0", className)}>
      <rect width="28" height="28" rx="6" fill="rgb(var(--accent-400))" />
      <path d="M7 20 L14 7.5 L21 20" fill="none" stroke="rgb(var(--n-950))" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10.6 15.6 H17.4" stroke="rgb(var(--n-950))" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function Brand({ size = 28, className, label = "APEX", muted = false }: { size?: number; className?: string; label?: string; muted?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark size={size} />
      <span className={cn("font-display text-[15px] font-bold tracking-[-0.01em]", muted ? "text-zinc-400" : "text-zinc-50")}>{label}</span>
    </span>
  );
}
