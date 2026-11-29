import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  variant?: "default" | "accent" | "success" | "warning" | "danger" | "info" | "muted";
  size?: "sm" | "md";
  className?: string;
}

/** Compact status label. Small radius, sentence case — never a pill. */
export function Badge({ children, variant = "default", size = "sm", className }: BadgeProps) {
  const variantClasses = {
    default: "bg-surface-3 text-zinc-300 border-line-strong",
    accent: "bg-lime-400/10 text-lime-300 border-lime-400/25",
    success: "bg-success/10 text-success border-success/25",
    warning: "bg-warning/10 text-warning border-warning/25",
    danger: "bg-danger/10 text-danger border-danger/25",
    info: "bg-info/10 text-info border-info/25",
    muted: "bg-transparent text-zinc-500 border-line",
  };

  const sizeClasses = {
    sm: "h-5 text-2xs px-1.5",
    md: "h-6 text-xs px-2",
  };

  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded border font-medium", variantClasses[variant], sizeClasses[size], className)}>
      {children}
    </span>
  );
}
