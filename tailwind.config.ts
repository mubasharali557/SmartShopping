import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/components/**/*.{ts,tsx}", "./src/app/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#171412", soft: "#3b3632", muted: "#6f6760" },
        canvas: "#faf8f5",
        sand: { DEFAULT: "#efe9e1", deep: "#e3dacd" },
        clay: { DEFAULT: "#a8432a", dark: "#8a3520", light: "#f6e6df" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "ui-serif", "Georgia", "serif"],
      },
      maxWidth: { site: "84rem" },
      keyframes: {
        "fade-up": { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "none" } },
        "slide-in": { from: { transform: "translateX(-100%)" }, to: { transform: "none" } },
        "fade-in": { from: { opacity: "0" }, to: { opacity: "1" } },
        "page-in": { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        "hero-zoom": { from: { transform: "scale(1.06)" }, to: { transform: "scale(1)" } },
        pop: { "0%": { transform: "scale(.6)" }, "60%": { transform: "scale(1.15)" }, "100%": { transform: "scale(1)" } },
      },
      animation: {
        "fade-up": "fade-up .7s cubic-bezier(.2,.7,.2,1) both",
        "slide-in": "slide-in .3s cubic-bezier(.2,.7,.2,1) both",
        "fade-in": "fade-in .2s ease-out both",
        "page-in": "page-in .45s cubic-bezier(.2,.7,.2,1) both",
        "hero-zoom": "hero-zoom 1.6s cubic-bezier(.2,.7,.2,1) both",
        pop: "pop .35s cubic-bezier(.2,.7,.2,1) both",
      },
    },
  },
  plugins: [],
};
export default config;
