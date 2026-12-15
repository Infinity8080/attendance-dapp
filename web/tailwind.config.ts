import type { Config } from "tailwindcss";

const config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: "#f2eee3",
          deep: "#e7e0cf",
          card: "#faf7ee",
        },
        ink: {
          DEFAULT: "#16181d",
          soft: "#4a4f58",
          faint: "#8b8f93",
        },
        stamp: "#b23a2e",
        ledger: "#2f6b4f",
        ochre: "#9a7a2c",
      },
      borderColor: {
        rule: "rgba(22, 24, 29, 0.14)",
        strong: "rgba(22, 24, 29, 0.55)",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        press: "4px 4px 0 0 rgba(22, 24, 29, 0.92)",
        small: "2px 2px 0 0 rgba(22, 24, 29, 0.92)",
      },
      keyframes: {
        rise: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        stampIn: {
          "0%": { opacity: "0", transform: "scale(1.5) rotate(-10deg)" },
          "55%": { opacity: "1" },
          "100%": { opacity: "1", transform: "scale(1) rotate(-2deg)" },
        },
      },
      animation: {
        rise: "rise 520ms cubic-bezier(0.2, 0.7, 0.3, 1) both",
        stamp: "stampIn 560ms cubic-bezier(0.2, 0.7, 0.3, 1) both",
      },
    },
  },
  plugins: [],
} satisfies Config;

export default config;
