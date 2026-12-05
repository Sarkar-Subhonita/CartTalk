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
        linen: "#FAF8F5",
        sand: "#F3EFE8",
        espresso: "#1C1917",
        terracotta: "#C2410C",
        sage: "#15803D",
      },
    },
  },
  plugins: [],
};

export default config;
