"use client";
import { useEffect, useRef, useState } from "react";

/** Observes an element's rendered width so SVG charts can draw in real CSS pixels. */
export function useElementWidth<T extends HTMLElement>(initial = 900) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => { const w = Math.round(el.getBoundingClientRect().width); if (w > 0) setWidth(w); };
    update();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}
