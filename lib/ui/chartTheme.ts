/**
 * Chart theme — the single source of colour and type for SVG visualisations.
 * Values mirror the CSS tokens in app/globals.css (`--ch-*`, `--n-*`).
 * SVG presentation attributes cannot resolve CSS variables reliably, so charts
 * read these constants instead. Keep both in sync (see docs/design-system.md).
 */
export const CHANNEL_COLOR: Record<string, string> = {
  speed: "#e4e4e7",
  throttle: "#4ade80",
  brake: "#f87171",
  gear: "#c084fc",
  steer: "#fbbf24",
  delta: "#60a5fa",
};

export const CHART = {
  bg: "#09090b",
  laneA: "#0d0d10",
  laneB: "#0b0b0d",
  grid: "#1f1f24",
  gridStrong: "#34343b",
  axis: "#8c8c96",       // 6.0:1 on bg — readable axis labels
  axisStrong: "#a9a9b2",
  ref: "#a1a1aa",        // reference lap: neutral grey, dashed (7.6:1 on bg), still darker than the speed trace
  cursor: "#e4e4e7",
  loss: "#f87171",       // time lost (user slower) — always paired with "+" sign
  gain: "#2dd4bf",       // time gained — teal, separable from red for CVD
  accent: "#a3e635",
  warning: "#fbbf24",
  font: "var(--font-mono), ui-monospace, SFMono-Regular, monospace",
} as const;

export const channelColor = (id: string, fallback = "#a9a9b2") => CHANNEL_COLOR[id] ?? fallback;
