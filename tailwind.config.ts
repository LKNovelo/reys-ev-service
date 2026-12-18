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
          canvas: "var(--canvas)",
          surface: "var(--surface)",
          border: "var(--border)",
          dark: "var(--dark)",
          muted: "var(--muted)",
          green: "rgb(var(--green) / <alpha-value>)",
          "green-dk": "var(--green-dk)",
          "green-lt": "var(--green-lt)",
          "green-ink": "var(--green-ink)",
          blue: "rgb(var(--blue) / <alpha-value>)",
          "blue-lt": "var(--blue-lt)",
          action: "var(--action)",
          ink: "#1a1a1a",
          amber: "#F5A623",
          "amber-ink": "var(--amber-ink)",
          "amber-lt": "var(--amber-lt)",
          error: "var(--error)",
          "error-lt": "var(--error-lt)",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "Oswald", "sans-serif"],
        body:    ["var(--font-body)", "Source Sans 3", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "12px",
        pill: "100px",
      },
    },
  },
  plugins: [],
};

export default config;
