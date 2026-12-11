import type { MetadataRoute } from "next";
import { BRAND_BRIGHT, BRAND_PAPER } from "@/components/brand/brand";
import { COMPANY } from "@/data/site";
import { SITE_URL } from "@/data/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: COMPANY.name,
    short_name: COMPANY.shortName,
    description: COMPANY.about,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: BRAND_PAPER,
    theme_color: BRAND_BRIGHT,
    categories: ["business", "productivity"],
    // Lets the site ask Chrome whether its own app is installed (the drawer's "Install the app" item).
    related_applications: [{ platform: "webapp", url: `${SITE_URL}/manifest.webmanifest` }],
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
