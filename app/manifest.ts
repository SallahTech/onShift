import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RotaSnap",
    short_name: "RotaSnap",
    description: "Your work rota, in your calendar.",
    start_url: "/",
    display: "standalone",
    background_color: "#f2f3f5",
    theme_color: "#f2f3f5",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
