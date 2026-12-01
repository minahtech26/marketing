import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Marketly",
    short_name: "Marketly",
    description: "Discover brands, products, and promotions worth your attention.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F7F3",
    theme_color: "#386B55",
  };
}
