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
        brand: {
          coral: "#F0483E",
          sky: "#0EA5E9",
          emerald: "#10B981",
          amber: "#F59E0B",
          violet: "#7C3AED",
          ink: "#0F172A",
        },
      },
      fontFamily: {
        sans: ["var(--font-bevietnam)", "var(--font-notojp)", "system-ui", "sans-serif"],
        jp: ["var(--font-notojp)", "var(--font-bevietnam)", "sans-serif"],
        handwriting: ["var(--font-klee)", "var(--font-notojp)", "serif"],
      },
      boxShadow: {
        glass: "0 10px 30px -10px rgba(15, 23, 42, 0.12), inset 0 1px 0 0 rgba(255, 255, 255, 0.85)",
        "glass-hover": "0 18px 40px -12px rgba(15, 23, 42, 0.18), inset 0 1px 0 0 rgba(255, 255, 255, 0.95)",
        "soft-btn": "0 6px 16px -4px rgba(15, 23, 42, 0.18)",
      },
    },
  },
  plugins: [],
};

export default config;
