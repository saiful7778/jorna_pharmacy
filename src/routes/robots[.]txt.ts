import { createFileRoute } from "@tanstack/react-router";

import { env } from "#/lib/env";
import { makeRobotsTxt } from "#/lib/robots";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      GET: () => {
        const origin = new URL(env.VITE_SITE_URL);

        return new Response(
          makeRobotsTxt({
            rules: [
              {
                userAgent: "*",
                allow: "/",
                disallow: [
                  "/sign-in",
                  "/sign-up",
                  "/forgot-password",
                  "/reset-password",
                  "/auth-error",
                  "/dashboard",
                  "/api",
                ],
              },
            ],
            sitemap: `${origin.origin}/sitemap.xml`,
            host: origin.hostname,
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "text/plain; charset=utf-8",
              "X-Content-Type-Options": "nosniff",
              "Cache-Control":
                "public, max-age=3600, stale-while-revalidate=3600",
            },
          }
        );
      },
    },
  },
});
