import type { Config } from "tailwindcss";

/**
 * Tailwind CSS v4 is configured through @theme in src/app/globals.css.
 * This file documents the token palette for editors and integrations.
 */
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        navy: "#0B1F33",
        navy2: "#102B40",
        card: "#103747",
        teal: "#16A39A",
        mint: "#70D6C1",
        amber: "#FFC66D",
        ink: "#F5F7FA",
        muted: "#A8BAC8",
      },
    },
  },
  plugins: [],
};

export default config;
