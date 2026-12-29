import path from "node:path";

import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { configDefaults, defineConfig } from "vitest/config";

const dirname = import.meta.dirname;

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    passWithNoTests: true,
    env: {
      ENVIRONMENT: "test",
      VITE_ENVIRONMENT: "test",
      SKIP_ENV_VALIDATION: "true",
    },
    coverage: {
      provider: "istanbul",
      reporter: ["text", "html", "lcov"],
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.{test,spec}.{ts,tsx}",
        "src/test/**",
        "src/routeTree.gen.ts",
      ],
    },
    projects: [
      {
        extends: true,
        plugins: [viteReact()],
        test: {
          name: "dom",
          environment: "jsdom",
          setupFiles: ["./test/setup.ts"],
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: [
            ...configDefaults.exclude,
            "src/**/*.worker.{test,spec}.ts",
          ],
        },
      },
      {
        extends: true,
        plugins: [
          cloudflareTest({ config: true }),
          tanstackStart(),
          viteReact(),
        ],
        test: {
          name: "worker",
          include: ["src/**/*.worker.{test,spec}.ts"],
        },
      },
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(dirname, ".storybook") }),
        ],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [{ browser: "chromium" }],
          },
        },
      },
    ],
  },
});
