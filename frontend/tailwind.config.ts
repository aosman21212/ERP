import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#004AAD",
          dark: "#003A8C",
          light: "#2E6FD6",
        },
      },
    },
  },
  plugins: [],
};

export default config;
