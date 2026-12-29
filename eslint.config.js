// @ts-check
// https://github.com/storybookjs/eslint-plugin-storybook#configuration-flat-config-format
import eslintReact from "@eslint-react/eslint-plugin";
import { tanstackConfig } from "@tanstack/eslint-config";
import prettier from "eslint-config-prettier/flat";
import reactHooks from "eslint-plugin-react-hooks";
import reactRefresh from "eslint-plugin-react-refresh";
import storybook from "eslint-plugin-storybook";

export default [
  {
    ignores: [
      "eslint.config.js",
      "vite.config.ts",
      "vitest.config.ts",
      "cloudflare.config.ts",
      "drizzle.config.ts",
      "drizzle.studio.local.config.ts",
      "drizzle.studio.prod.config.ts",
      ".storybook/**",
      ".cloudflare/**",
      ".opencode/**",
      ".output/**",
      ".wrangler/**",
      "dist/**",
      "storybook-static/**",
      "src/routeTree.gen.ts",
      "worker-configuration.d.ts",
      "vitest.shims.d.ts",
    ],
  },
  { linterOptions: { reportUnusedDisableDirectives: "warn" } },
  ...tanstackConfig,
  eslintReact.configs["recommended-typescript"],
  reactHooks.configs.flat.recommended,
  eslintReact.configs["disable-conflict-eslint-plugin-react-hooks"],
  {
    // Prettier (@trivago/prettier-plugin-sort-imports) owns import ordering.
    rules: { "import/order": "off", "sort-imports": "off" },
  },
  {
    ...reactRefresh.configs.vite,
    // TanStack Router routes export `Route`; shadcn/ui modules export variants/helpers.
    files: ["src/**/*.{jsx,tsx}"],
    ignores: ["src/components/ui/**", "src/routes/**"],
    rules: {
      ...reactRefresh.configs.vite.rules,
      "react-refresh/only-export-components": [
        "error",
        {
          allowConstantExport: true,
          allowCompoundComponents: true,
        },
      ],
    },
  },
  ...storybook.configs["flat/recommended"].map((config) => ({
    ...config,
    // Config lives outside tsconfig include.
    ignores: [...(config.ignores ?? []), ".storybook/**"],
  })),
  prettier,
];
