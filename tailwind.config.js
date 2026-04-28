/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#1677FF",
          tech: "#00A3FF",
          danger: "#EF4444",
          warning: "#FB923C",
          success: "#22C55E",
        },
      },
      boxShadow: {
        glass: "0 8px 32px rgba(0, 122, 255, 0.12)",
      },
      borderRadius: {
        panel: "24px",
        card: "18px",
      },
    },
  },
  plugins: [],
};
