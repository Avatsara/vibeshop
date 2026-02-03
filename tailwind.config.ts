import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/app/**/*.{ts,tsx}",
    "./src/components/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        display: ["Fraunces", "serif"],
        sans: ["Space Grotesk", "sans-serif"]
      },
      colors: {
        ink: "#111111",
        sand: "#f2efe8",
        clay: "#c97f4f",
        moss: "#2f4f3f",
        ember: "#e86b4f"
      },
      boxShadow: {
        card: "0 18px 40px rgba(0, 0, 0, 0.18)"
      }
    }
  },
  plugins: []
};

export default config;
