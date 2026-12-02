import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Doces da Chrys · Encomendas",
    short_name: "Doces da Chrys",
    description: "Escolha seus doces e faça sua encomenda pelo WhatsApp.",
    // Ao abrir o app instalado, o cliente cai direto na vitrine de pedidos de Natal.
    start_url: "/natal",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait",
    background_color: "#8f0f16",
    theme_color: "#8f0f16",
    lang: "pt-BR",
    categories: ["food", "shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    shortcuts: [
      {
        name: "Fazer encomenda",
        short_name: "Encomendar",
        url: "/natal",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Acompanhar pedido",
        short_name: "Acompanhar",
        url: "/acompanhar",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
