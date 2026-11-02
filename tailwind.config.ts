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
          50: '#fefce8',
          100: '#fef9c3',
          400: '#facc15',
          500: '#eab308', // Primary Yellow
          600: '#ca8a04', // Hover Yellow
          700: '#a16207',
          900: '#713f12',
        },
      },
    },
  },
  plugins: [],
};
export default config;