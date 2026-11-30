"use client";
import { useCopy } from "../../shared/i18n/react";
import { cn } from "@/lib/utils";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  hoverable?: boolean;
  accent?: boolean;
  padding?: "none" | "sm" | "md" | "lg";
}

export function Card({ children, className, hoverable = false, accent = false, padding = "md" }: CardProps) {
  const paddingClasses = {
    none: "",
    sm: "p-3",
    md: "p-4",
    lg: "p-6",
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-line bg-surface-1",
        paddingClasses[padding],
        hoverable && "cursor-pointer transition-colors hover:border-line-strong hover:bg-surface-2",
        accent && "border-lime-400/25",
        className
      )}
    >
      {children}
    </div>
  );
}

interface CardHeaderProps {
  children: React.ReactNode;
  className?: string;
}

export function CardHeader({ children, className }: CardHeaderProps) {
  return (
    <div className={cn("flex items-center justify-between mb-4", className)}>
      {children}
    </div>
  );
}

interface CardTitleProps {
  children: React.ReactNode;
  className?: string;
  label?: string;
}

export function CardTitle({ children, className, label }: CardTitleProps) {
  const copy = useCopy();
  return (
    <div className={className}>
      {label && (
        <p className="apex-label mb-1">{copy(label)}</p>
      )}
      <h3 className="text-sm font-semibold text-zinc-100">{children}</h3>
    </div>
  );
}
