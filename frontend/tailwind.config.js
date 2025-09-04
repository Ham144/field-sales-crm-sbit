/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [require("daisyui"), require("tailwindcss-animate")],
  daisyui: {
    themes: [
      {
        indigoTheme: {
          primary: "#4F46E5",
          "primary-content": "#FFFFFF",
          secondary: "#A78BFA",
          "secondary-content": "#FFFFFF",
          accent: "#06B6D4",
          "accent-content": "#FFFFFF",
          neutral: "#1E1B4B",
          "neutral-content": "#E0E7FF",
          "base-100": "#0F172A", // Super dark blue-gray
          "base-200": "#1E293B",
          "base-300": "#334155",
          info: "#38BDF8",
          success: "#22C55E",
          warning: "#F59E0B",
          error: "#EF4444",
        },
      },
    ],
  },
};
