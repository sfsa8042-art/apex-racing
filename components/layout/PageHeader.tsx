"use client";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Header for application pages. A mono section label (where the page lives in
 * the product), a display title, an optional description, and right-aligned
 * actions/meta. Marketing eyebrows (lime caps) are reserved for public pages.
 */
export function PageHeader({ section, title, description, actions, className }: {
  section?: ReactNode; title: ReactNode; description?: ReactNode; actions?: ReactNode; className?: string;
}) {
  return (
    <header className={cn("flex flex-col gap-5 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div className="min-w-0">
        {section && <p className="apex-label mb-2.5 flex items-center gap-2">{section}</p>}
        <h1 className="apex-page-title">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-zinc-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** Standard width and gutters for application pages. */
export function AppPage({ children, className, wide = false }: { children: ReactNode; className?: string; wide?: boolean }) {
  return <div className={cn("mx-auto w-full px-4 py-6 sm:px-8 sm:py-8", wide ? "max-w-[1440px]" : "max-w-6xl", className)}>{children}</div>;
}

/** Section heading inside an application page. */
export function SectionHeading({ title, aside, id }: { title: ReactNode; aside?: ReactNode; id?: string }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <h2 id={id} className="text-base font-semibold tracking-tight text-zinc-100">{title}</h2>
      {aside && <div className="shrink-0 text-sm">{aside}</div>}
    </div>
  );
}
