import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      screens: {
        // Named layout modes — do not rely on device labels alone.
        mobile: "480px",
        tablet: "768px",
        lap: "1024px",
        nav: "1200px", // desktop navigation becomes safe
        desk: "1440px",
        wide: "1920px",
      },
      colors: {
        ivory: "#F5F0EB",
        sand: "#EAE6DF",
        card: "#FFFFFF",
        ink: "#242321",
        stone: "#77736D",
        teal: "#174E49",
        "teal-2": "#39766E",
        line: "#D9D5CE",
        mist: "#B8C8C2",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      maxWidth: {
        page: "1440px",
      },
      spacing: {
        "header": "var(--header-h)",
        "page-x": "var(--page-pad-x)",
        "section-y": "var(--section-y)",
      },
      boxShadow: {
        frame: "0 18px 40px rgba(36, 35, 33, 0.06)",
      },
      zIndex: {
        header: "40",
        drawer: "100",
        modal: "110",
      },
    },
  },
  plugins: [],
};

export default config;
