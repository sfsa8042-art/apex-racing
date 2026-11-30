import { cn } from "@/lib/utils";
import { type ButtonHTMLAttributes, forwardRef } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "outline";
export type ButtonSize = "sm" | "md" | "lg";

const base =
  "inline-flex select-none items-center justify-center whitespace-nowrap font-medium " +
  "transition-[background-color,border-color,color,box-shadow,transform] duration-fast ease-standard active:translate-y-px " +
  "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-lime-400 font-semibold text-fg-on-accent hover:bg-lime-300 active:bg-lime-500",
  secondary: "border border-line-strong bg-surface-3 text-zinc-100 hover:border-zinc-600 hover:bg-zinc-800",
  ghost: "bg-transparent text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100",
  danger: "border border-danger/30 bg-danger/10 text-danger hover:bg-danger/15",
  outline: "border border-line-strong bg-transparent text-zinc-200 hover:border-zinc-600 hover:bg-white/[0.03] hover:text-zinc-50",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-8 gap-1.5 rounded-md px-3 text-xs",
  md: "h-10 gap-2 rounded-lg px-4 text-sm",
  lg: "h-12 gap-2 rounded-lg px-5 text-[15px]",
};

/** Shared class recipe so links (<Link>, <a>) can look exactly like buttons. */
export function buttonVariants({ variant = "primary", size = "md", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(base, variants[variant], sizes[size], className);
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", className, children, type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={buttonVariants({ variant, size, className })} {...props}>
      {children}
    </button>
  )
);
Button.displayName = "Button";
