"use client";

import { useCopy } from "@/context/LanguageContext";
import { heroPhoto } from "@/lib/catalog/heroPhoto";

/**
 * Hero photograph, framed as an editorial plate on the right of the composition so the
 * headline sits on clean black and the car is never under the type.
 * Source: Wikimedia Commons original 8256×5504 JPEG (Osajus Photography, CC BY 2.0),
 * cropped to 16:9 and Lanczos-scaled to 1920 / 2560 / 3840 at WebP q≈96–98
 * with a high-quality JPEG fallback. Visible credit: <HeroCredit/> and /credits.
 *
 * Lighting: only the edges that meet text are darkened (a short left fade into the copy
 * column, a floor fade under the trace). The car itself is not dimmed.
 */
export function HeroVisual() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-[58vh] min-h-[340px] overflow-hidden lg:inset-y-0 lg:left-auto lg:right-0 lg:h-auto lg:w-[60%]" aria-hidden="true">
      <picture>
        <source
          type="image/webp"
          srcSet={[
            "/images/hero/mercedes-1920.webp 1920w",
            "/images/hero/mercedes-2560.webp 2560w",
            "/images/hero/mercedes-3840.webp 3840w",
          ].join(", ")}
          sizes="(min-width: 1024px) 60vw, 100vw"
        />
        <img
          src="/images/hero/mercedes-3840.jpg"
          srcSet="/images/hero/mercedes-3840.jpg 3840w"
          sizes="(min-width: 1024px) 60vw, 100vw"
          width={3840}
          height={2160}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-[46%_40%] brightness-[0.92] lg:object-[34%_42%]"
          fetchPriority="high"
          decoding="sync"
        />
      </picture>
      {/* Mobile: floor fade into the copy below the plate */}
      <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-zinc-950 via-zinc-950/70 to-transparent lg:hidden" />
      {/* Desktop: short left fade into the copy column, floor fade under the trace */}
      <div className="absolute inset-y-0 left-0 hidden w-[28%] bg-gradient-to-r from-zinc-950 via-zinc-950/60 to-transparent lg:block" />
      <div className="absolute inset-x-0 bottom-0 hidden h-[34%] bg-gradient-to-t from-zinc-950 via-zinc-950/75 to-transparent lg:block" />
      <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-zinc-950/70 to-transparent" />
    </div>
  );
}

/** Visible CC BY attribution: photographer, source, licence and the changes made. */
export function HeroCredit({ className = "" }: { className?: string }) {
  const copy = useCopy();
  return (
    <p className={`text-[11px] leading-4 text-zinc-400 ${className}`}>
      {copy("ds.cr.photo")}{" "}
      <a href={heroPhoto.source} target="_blank" rel="noopener noreferrer" className="text-zinc-300 underline decoration-zinc-600 underline-offset-2 hover:text-zinc-100">{heroPhoto.author}</a>
      {" · "}
      <a href={heroPhoto.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-zinc-600 underline-offset-2 hover:text-zinc-100">{heroPhoto.license}</a>
      {" · "}{copy("ds.cr.heroShort")}
    </p>
  );
}
