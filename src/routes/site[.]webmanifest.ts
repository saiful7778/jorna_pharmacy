import { createFileRoute } from "@tanstack/react-router";

import {
  APP_DESCRIPTION,
  APP_NAME,
  BACKGROUND_COLOR,
  THEME_COLOR_DARK,
} from "#/constant";

const manifest = {
  id: "/",
  name: APP_NAME,
  short_name: "Jorna",
  description: APP_DESCRIPTION,
  lang: "en",
  dir: "ltr",
  start_url: "/dashboard",
  scope: "/dashboard",
  display: "standalone",
  orientation: "portrait-primary",
  theme_color: THEME_COLOR_DARK,
  background_color: BACKGROUND_COLOR,
  categories: ["business", "productivity"],
  icons: [
    {
      src: "/web-app-manifest-192x192.png",
      sizes: "192x192",
      type: "image/png",
      purpose: "maskable",
    },
    {
      src: "/web-app-manifest-512x512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};

export const Route = createFileRoute("/site.webmanifest")({
  server: {
    handlers: {
      GET: () => {
        return new Response(JSON.stringify(manifest), {
          headers: { "Content-Type": "application/manifest+json" },
        });
      },
    },
  },
});
