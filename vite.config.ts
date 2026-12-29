import { cloudflare } from "@cloudflare/vite-plugin";
import { sentryTanstackStart } from "@sentry/tanstackstart-react/vite";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

import { publicMetadata } from "./plugins/metadata-plugin.ts";

const config = defineConfig(() => {
  return {
    resolve: { tsconfigPaths: true },
    define: {
      __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    },
    server: {
      port: 3000,
    },
    preview: {
      port: 4173,
    },
    plugins: [
      cloudflare({
        viteEnvironment: { name: "ssr" },
      }),
      publicMetadata(),
      devtools(),
      tailwindcss(),
      tanstackStart({
        serverFns: { base: "/_serverfn" },
        pages: [{ path: "/" }],
        prerender: {
          enabled: true,
          crawlLinks: true,
          filter: (page) => !page.path.startsWith("/dashboard"),
        },
      }),
      viteReact(),
      sentryTanstackStart({
        org: process.env.SENTRY_ORG,
        project: process.env.SENTRY_PROJECT,
        authToken: process.env.SENTRY_AUTH_TOKEN,
        sourcemaps: { delete: true },
      }),
    ],
  };
});

export default config;
