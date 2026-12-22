/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: { sans: ["Geist", "system-ui", "sans-serif"], ancha: ["Archivo", "Geist", "sans-serif"] },
      colors: {
        bien: "hsl(var(--bien))",
        tinta: "#1B1B1F", cobalto: "#2B3A66", verde: "#2E8B64", naranja: "#E0812B", rojo: "#D2453A", suave: "#F6F0E6", elevado: "#16181a", azul: "#1F2A48", noche: "#172038", arena: "#EADBC5", melocoton: "#F0A979", piedra: "#8a7f6e",
        ojo: "hsl(var(--ojo))",
        caro: "hsl(var(--caro))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        sube: { from: { transform: "scaleY(0)" }, to: { transform: "scaleY(1)" } },
        linea: { from: { opacity: "0", transform: "translateY(8px)" }, to: { opacity: "1", transform: "none" } },
        escaner: { "0%": { top: "0%", opacity: "0" }, "10%": { opacity: "1" }, "90%": { opacity: "1" }, "100%": { top: "100%", opacity: "0" } },
        veredicto: { from: { opacity: "0", transform: "translateY(40px) scale(.96)" }, to: { opacity: "1", transform: "none" } },
        capitulo: { from: { opacity: "0", transform: "translateY(18px)", filter: "blur(6px)" }, to: { opacity: "1", transform: "none", filter: "none" } },
        cinta: { from: { transform: "translateX(0)" }, to: { transform: "translateX(-50%)" } },
        trazo: { from: { strokeDashoffset: "1" }, to: { strokeDashoffset: "0" } },
        "sube-x": { from: { transform: "translateY(-50%) scaleX(0)" }, to: { transform: "translateY(-50%) scaleX(1)" } },
        barrido: { from: { transform: "translateX(-100%)" }, to: { transform: "translateX(300%)" } },
        despliega: { from: { gridTemplateRows: "0fr" }, to: { gridTemplateRows: "1fr" } },
        traqueteo: { "0%,100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(1px)" } },
        columpio: { "0%": { transform: "rotate(0)" }, "20%": { transform: "rotate(9deg)" }, "45%": { transform: "rotate(-6deg)" }, "70%": { transform: "rotate(3deg)" }, "100%": { transform: "rotate(0)" } },
        latido: { "0%": { boxShadow: "0 0 0 0 rgba(127,181,150,.7)" }, "70%": { boxShadow: "0 0 0 7px rgba(127,181,150,0)" }, "100%": { boxShadow: "0 0 0 0 rgba(127,181,150,0)" } },
        aparece: { from: { opacity: "0" }, to: { opacity: "1" } },
        imprime: { from: { transform: "translateY(-102%)" }, to: { transform: "translateY(0)" } },
        escanea: { "0%": { top: "-8%" }, "100%": { top: "100%" } },
        respira: { "0%,100%": { opacity: ".35" }, "50%": { opacity: "1" } },
        entra: { from: { opacity: "0", transform: "translateY(14px)" }, to: { opacity: "1", transform: "none" } },
        deriva: { from: { transform: "translate(0,0) scale(1)" }, to: { transform: "translate(60px,40px) scale(1.15)" } },
        sello: { "0%": { transform: "scale(.4) rotate(-12deg)", opacity: "0" }, "60%": { transform: "scale(1.12) rotate(3deg)", opacity: "1" }, "100%": { transform: "none", opacity: "1" } },
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
      },
      animation: {
        sube: "sube .6s cubic-bezier(.2,.8,.2,1) both",
        linea: "linea .5s cubic-bezier(.16,1,.3,1) both",
        escaner: "escaner 2.2s cubic-bezier(.45,0,.2,1) .3s both",
        veredicto: "veredicto .8s cubic-bezier(.16,1,.3,1) 2.6s both",
        cinta: "cinta 60s linear infinite",
        capitulo: "capitulo .6s cubic-bezier(.16,1,.3,1) both",
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
}
