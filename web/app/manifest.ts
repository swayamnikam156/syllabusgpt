import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "SyllabusGPT",
    short_name: "SyllabusGPT",
    start_url: "/",
    display: "standalone",
    background_color: "#f6efdf",
    theme_color: "#f6efdf",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
