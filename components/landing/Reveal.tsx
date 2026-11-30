"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One-shot reveal for blocks below the fold.
 * Progressive enhancement: content renders visible on the server and without
 * JavaScript. Only blocks that start outside the viewport are hidden after
 * hydration and faded in when they enter it. Reduced motion → no animation.
 */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "pending" | "shown">("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setState("pending");
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setState("shown");
      io.disconnect();
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const style = { "--reveal-delay": `${delay}ms`, opacity: state === "pending" ? 0 : undefined } as CSSProperties;
  return <div ref={ref} className={cn(state === "shown" && "animate-stagger-in", className)} style={style}>{children}</div>;
}
