import type { Config } from "tailwindcss";

/**
 * APEX design tokens → Tailwind.
 *
 * Every colour below resolves to a CSS custom property defined in
 * app/globals.css, so the whole interface is driven by one token source.
 * The legacy `zinc-*` and `lime-*` utilities used throughout the codebase are
 * deliberately aliased to the semantic neutral / accent ramps instead of
 * Tailwind's defaults. New code should prefer the semantic names
 * (`bg-canvas`, `bg-surface`, `text-fg-muted`, `border-line`, `text-accent` …).
 * See docs/design-system.md.
 */
const rgb = (v: string) => `rgb(var(${v}) / <alpha-value>)`;

const neutral = {
  50: rgb("--n-50"),
  100: rgb("--n-100"),
  200: rgb("--n-200"),
  300: rgb("--n-300"),
  400: rgb("--n-400"),
  500: rgb("--n-500"),
  600: rgb("--n-600"),
  700: rgb("--n-700"),
  800: rgb("--n-800"),
  900: rgb("--n-900"),
  950: rgb("--n-950"),
};

const accent = {
  200: rgb("--accent-200"),
  300: rgb("--accent-300"),
  400: rgb("--accent-400"),
  500: rgb("--accent-500"),
  600: rgb("--accent-600"),
};

const config: Config = {
  content: [
    "./shared/**/*.{js,ts,jsx,tsx,mdx}",
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./features/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    // Tightened radius scale: precise, not bubbly.
    borderRadius: {
      none: "0",
      sm: "3px",
      DEFAULT: "4px",
      md: "6px",
      lg: "8px",
      xl: "10px",
      "2xl": "12px",
      "3xl": "14px",
      full: "9999px",
    },
    extend: {
      colors: {
        zinc: neutral,
        lime: accent,
        apex: accent,
        canvas: rgb("--bg"),
        surface: {
          DEFAULT: rgb("--surface-1"),
          1: rgb("--surface-1"),
          2: rgb("--surface-2"),
          3: rgb("--surface-3"),
          interactive: rgb("--surface-interactive"),
        },
        fg: {
          DEFAULT: rgb("--fg"),
          secondary: rgb("--fg-secondary"),
          muted: rgb("--fg-muted"),
          disabled: rgb("--fg-disabled"),
          "on-accent": rgb("--fg-on-accent"),
        },
        line: {
          DEFAULT: rgb("--line"),
          subtle: rgb("--line-subtle"),
          strong: rgb("--line-strong"),
        },
        accent: {
          DEFAULT: rgb("--accent-400"),
          hover: rgb("--accent-300"),
          active: rgb("--accent-500"),
        },
        success: rgb("--success"),
        warning: rgb("--warning"),
        danger: rgb("--danger"),
        info: rgb("--info"),
        ch: {
          speed: rgb("--ch-speed"),
          throttle: rgb("--ch-throttle"),
          brake: rgb("--ch-brake"),
          gear: rgb("--ch-gear"),
          steer: rgb("--ch-steer"),
          delta: rgb("--ch-delta"),
          loss: rgb("--ch-loss"),
          gain: rgb("--ch-gain"),
          ref: rgb("--ch-ref"),
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      fontSize: {
        "2xs": ["11px", { lineHeight: "14px" }],
      },
      transitionDuration: {
        DEFAULT: "160ms",
        fast: "120ms",
        base: "160ms",
        slow: "240ms",
      },
      transitionTimingFunction: {
        DEFAULT: "cubic-bezier(0.2, 0, 0, 1)",
        standard: "cubic-bezier(0.2, 0, 0, 1)",
        emphasized: "cubic-bezier(0.22, 1, 0.36, 1)",
      },
      boxShadow: {
        overlay: "0 24px 48px -12px rgb(0 0 0 / 0.6), 0 0 0 1px rgb(var(--line) / 1)",
        raised: "0 1px 0 0 rgb(255 255 255 / 0.03) inset, 0 8px 24px -12px rgb(0 0 0 / 0.5)",
      },
      animation: {
        "fade-in": "fadeIn 0.24s cubic-bezier(0.2, 0, 0, 1)",
        "slide-up": "slideUp 0.24s cubic-bezier(0.2, 0, 0, 1)",
        "hero-rise": "heroRise 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        "hero-visual": "heroVisual 0.8s cubic-bezier(0.22, 1, 0.36, 1) both",
      },
      keyframes: {
        fadeIn: { from: { opacity: "0" }, to: { opacity: "1" } },
        slideUp: {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        heroRise: {
          from: { opacity: "0", transform: "translateY(12px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        heroVisual: {
          from: { opacity: "0", transform: "scale(1.02)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
