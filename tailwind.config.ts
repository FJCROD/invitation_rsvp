import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ivory: "#F8F4EC", // Marfil cálido — fondo principal
        champagne: "#EDE2D2", // Beige champagne — superficies y bloques alternos
        sand: "#D8C5AD", // Arena suave — líneas, bordes, marcos
        taupe: "#B6A58A", // Taupe — subtítulos y etiquetas
        olive: "#78816A", // Verde oliva suave — acentos orgánicos
        coffee: "#604B38", // Café elegante — tipografía, botones, íconos
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        body: ["var(--font-body)", "system-ui", "sans-serif"],
      },
      letterSpacing: {
        editorial: "0.28em",
        wideish: "0.18em",
      },
    },
  },
  plugins: [],
};

export default config;
