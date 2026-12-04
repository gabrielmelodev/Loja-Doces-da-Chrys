import { Hanken_Grotesk, Young_Serif } from "next/font/google";

const titulo = Young_Serif({
  weight: "400",
  subsets: ["latin"],
  variable: "--fonte-titulo",
  display: "swap",
});

const texto = Hanken_Grotesk({
  subsets: ["latin"],
  variable: "--fonte-texto",
  display: "swap",
});

/** Aplique no elemento raiz da página: define as duas variáveis de fonte. */
export const classesFontes = `${titulo.variable} ${texto.variable}`;
