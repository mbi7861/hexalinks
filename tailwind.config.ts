import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        /* --- Legacy light tokens (still used by /about, /blog, /projects, /services) --- */
        background: "#ffffff",
        foreground: "#1a1a1a",
        accent: "#1a1a1a",
        "accent-light": "#555555",
        "accent-dark": "#000000",
        muted: "#999999",
        "surface-1": "#f7f7f7",
        "surface-2": "#eeeeee",
        "surface-3": "#e0e0e0",
        border: "#e5e5e5",

        /* --- Hexalinks brand system --- */
        /* Light surfaces, warm neutral steps that sit with red + gold. */
        paper: {
          DEFAULT: "#ffffff",
          2: "#F7F7F5",
          3: "#F1F0EC",
          4: "#E8E6E0",
          5: "#DDDAD2",
          6: "#C9C5BB",
        },
        /* Type. Graphite. */
        ink: {
          DEFAULT: "#242424",
          dim: "#5E5E5E",
          faint: "#8C8C8C",
        },
        /* Logo red — see docs in globals.css. */
        brand: {
          DEFAULT: "#E51B23", // logo red
          soft: "#FFC400",    // logo gold, for accents and washes
          deep: "#B5121B",    // deep red
        },
        /* Logo gold — fills and highlights; never text on white. */
        gold: {
          DEFAULT: "#FFC400",
          deep: "#E69A00",
          soft: "#FFF6D6",
        },
        /* Semantic. Brand is red too, so errors always pair colour with an icon/message. */
        danger: "#ff6b6b",
        line: {
          DEFAULT: "rgba(36,36,36,0.10)",
          strong: "rgba(36,36,36,0.22)",
        },
      },
      fontSize: {
        hero: ["clamp(3rem, 8vw, 5.625rem)", { lineHeight: "1", letterSpacing: "-0.01em", fontWeight: "500" }],
        section: ["clamp(2.8rem, 7vw, 5.625rem)", { lineHeight: "1", letterSpacing: "-0.02em", fontWeight: "500" }],
        subtitle: ["clamp(1.25rem, 2vw, 1.5rem)", { lineHeight: "1.3", letterSpacing: "0.02em" }],

        /* Display scale */
        // min(…vh) keeps a four-line hero headline short enough for its CTAs to fit on 1366×768-class laptops.
        display: ["clamp(2.375rem, min(7.2vw, 10.5vh), 6.5rem)", { lineHeight: "0.94", letterSpacing: "-0.038em", fontWeight: "500" }],
        "display-sm": ["clamp(2.25rem, 5vw, 4rem)", { lineHeight: "1.02", letterSpacing: "-0.032em", fontWeight: "500" }],
        "display-xs": ["clamp(1.75rem, 3.2vw, 2.5rem)", { lineHeight: "1.1", letterSpacing: "-0.025em", fontWeight: "500" }],
        lead: ["clamp(1.0625rem, 1.45vw, 1.3125rem)", { lineHeight: "1.55", letterSpacing: "-0.008em" }],
        eyebrow: ["0.75rem", { lineHeight: "1", letterSpacing: "0.18em", fontWeight: "500" }],
      },
      fontFamily: {
        sans: ["var(--font-suisse)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        "8xl": "1600px",
        shell: "1440px",
      },
      spacing: {
        gutter: "clamp(1.25rem, 5vw, 5rem)",
        /* Vertical rhythm between sections. Pages can tighten it by setting --section-space. */
        section: "var(--section-space, clamp(5rem, 11vw, 10.5rem))",
      },
      animation: {
        marquee: "marquee 30s linear infinite",
        "marquee-reverse": "marquee-reverse 30s linear infinite",
        "spin-slow": "spin 8s linear infinite",
        "pulse-slow": "pulse 4s ease-in-out infinite",
        "drift-a": "drift-a 22s ease-in-out infinite",
        "drift-b": "drift-b 28s ease-in-out infinite",
        "drift-c": "drift-c 34s ease-in-out infinite",
        "scan": "scan 6s linear infinite",
        orbit: "orbit calc(var(--duration) * 1s) linear infinite",
        "orbit-pulse": "orbit-pulse 3.2s cubic-bezier(0.16, 1, 0.3, 1) infinite",
        "beam-flow": "beam-flow 1.1s linear infinite",
        "sector-progress": "sector-progress var(--cycle, 4.5s) linear forwards",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        "marquee-reverse": {
          "0%": { transform: "translateX(-50%)" },
          "100%": { transform: "translateX(0%)" },
        },
        "drift-a": {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1)" },
          "50%": { transform: "translate3d(4%,-6%,0) scale(1.12)" },
        },
        "drift-b": {
          "0%,100%": { transform: "translate3d(0,0,0) scale(1.05)" },
          "50%": { transform: "translate3d(-5%,4%,0) scale(0.95)" },
        },
        "drift-c": {
          "0%,100%": { transform: "translate3d(0,0,0) scale(0.95)" },
          "50%": { transform: "translate3d(6%,5%,0) scale(1.15)" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(400%)" },
        },
        orbit: {
          "0%": {
            transform: "rotate(calc(var(--angle) * 1deg)) translateY(calc(var(--radius) * 1px)) rotate(calc(var(--angle) * -1deg))",
          },
          "100%": {
            transform:
              "rotate(calc(var(--angle) * 1deg + 360deg)) translateY(calc(var(--radius) * 1px)) rotate(calc(var(--angle) * -1deg - 360deg))",
          },
        },
        "orbit-pulse": {
          "0%": { transform: "scale(1)", opacity: "0.6" },
          "100%": { transform: "scale(1.85)", opacity: "0" },
        },
        "beam-flow": {
          to: { strokeDashoffset: "-18" },
        },
        "sector-progress": {
          from: { transform: "scaleX(0)" },
          to: { transform: "scaleX(1)" },
        },
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        "in-out-quint": "cubic-bezier(0.83, 0, 0.17, 1)",
      },
      backgroundImage: {
        "brand-sweep": "linear-gradient(100deg, #B5121B 0%, #E51B23 55%, #FFC400 100%)",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
export default config;
