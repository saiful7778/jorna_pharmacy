import { createFileRoute } from "@tanstack/react-router";

import { PAGES } from "#/constant/pages";
import { env } from "#/lib/env";
import { makeSitemap } from "#/lib/sitemap";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        return new Response(makeSitemap([...PAGES()], env.VITE_SITE_URL), {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "X-Content-Type-Options": "nosniff",
            "Cache-Control":
              "public, max-age=3600, stale-while-revalidate=3600",
          },
        });
      },
    },
  },
});
