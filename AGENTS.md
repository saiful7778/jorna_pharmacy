# jorna-pharmacy

Boilerplate for Jorna Pharmacy. TanStack Start (SSR) on Cloudflare Workers, React 19, Tailwind v4, Better Auth dashboard. English only — no translation layer. Email uses `worker-mailer` over Gmail SMTP.

- **Owner:** Milon Chandra Day — milon.chandra.dey.92@gmail.com
- **Developer:** Saiful Islam — saiful@mail.saifulislamrafi.com — https://saifulislamrafi.com

Package manager is **pnpm** only (`pnpm-lock.yaml`, `pnpm-workspace.yaml`).

## Commands

```bash
pnpm dev          # vite dev on :3000; regenerates routeTree.gen.ts
pnpm typecheck    # tsc --noEmit
pnpm lint         # eslint
pnpm check        # prettier --check on src/**/*.{ts,tsx}
pnpm format       # prettier --write + eslint --fix
pnpm build        # vite build -> .cloudflare/output (verify routing/plugin changes)
pnpm storybook:dev # :6006, framework @storybook/tanstack-react
pnpm deploy:prod  # cf deploy (production Worker "web")
pnpm deploy:stage # cf deploy --mode staging (staging Worker "web-staging")
pnpm db:generate  # drizzle-kit generate -> migrations/*.sql
pnpm test         # vitest (jsdom unit tests + storybook browser tests)
```

Verify with `pnpm typecheck && pnpm lint && pnpm check` before claiming work is done; add `pnpm build` when you touched routing, `vite.config.ts`, or `plugins/`.

`pnpm generate-routes` is just an alias for `vite build` — there is no separate route-generation step to run.

## Testing

- Unit tests live next to the code as `src/**/*.test.ts`; they run in the `jsdom` Vitest project (config in `vitest.config.ts`).
- `test/setup.ts` loads `@testing-library/jest-dom`; `test/**/*.test.ts` runs in the Workers runtime via `@cloudflare/vitest-plugin` (`cloudflare.config.ts`).
- The `storybook` Vitest project adds a browser smoke test from `src/components/ui/button.stories.tsx`.
- `pnpm test` needs Playwright browsers: `pnpm exec playwright install chromium`.
- Focused run: `pnpm exec vitest run <path>`.

## Gotchas

- Import aliases are `#/*` → `src/*`. There is **no `@/` alias**, despite what shadcn docs show; `components.json` uses `#/` everywhere.
- Generated, never edit: `src/routeTree.gen.ts`, `worker-configuration.d.ts` (`pnpm cf-typegen`), `.cloudflare/`.
- Pre-commit runs husky + lint-staged: prettier, then `eslint --max-warnings 0` on staged `src/**/*.{ts,tsx}`. Fix or scope-disable any warnings before committing.
- Commit with `pnpm commit`; `.husky/commit-msg` enforces commitlint conventional commits.
- `VITE_SITE_URL` is required (`src/lib/env.ts` validates it as a URL). Copy `.env.example`; `SKIP_ENV_VALIDATION=true` bypasses checks.
- Tailwind is v4: no `tailwind.config.*`. Design tokens live in `@theme` / `:root` in `src/styles.css`.
- `cloudflare.config.ts` is the deploy truth (`main: src/server.ts`). `wrangler.jsonc` is kept only for the Wrangler-based scripts (`cf-typegen`), so mirror name, entrypoint, bindings and compatibility changes there. Vite's default modes pick the branch: `development` (`cf dev`) → local config, `production` (`cf build`/`cf deploy`) → production (`web`, `web.jorna-pharmacy.workers.dev`, `jornapharmacy-db`), `--mode staging` → staging (`web-staging`, `web-staging.jorna-pharmacy.workers.dev`, `jornapharmacy-db-stage`).
- `worker-mailer` talks to Gmail SMTP directly (`smtp.gmail.com:587`, STARTTLS). `MAIL_USER` is `milon.chandra.dey.92@gmail.com` and `MAIL_PASS` is a Gmail App Password secret. `VITE_SUPPORT_MAIL` / `VITE_SYSTEM_MAIL` must stay on the same Gmail address because Gmail only sends from the authenticated user.
- `VITE_TURNSTILE_SITE_KEY` is the managed widget sitekey (`jorna-pharmacy`); Turnstile stays skipped in development. `TURNSTILE_SECRET_KEY` lives in `.env.*.local` and as a Worker secret on `web` and `web-staging`.

## Architecture

- Requests: `src/server.ts` wraps the TanStack Start handler with rate limiting and security headers, and consumes the `mail-queue` Cloudflare Queue for outbound mail.
- Observability: Sentry wraps the Worker and TanStack Start handlers (`src/server.ts`, `src/start.ts`, `src/lib/sentry-config.ts`). `SENTRY_DSN` is a Worker secret (Sentry stays off when unset), `VITE_SENTRY_DSN` is the optional browser DSN, and source map upload reads `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN`. Server logs are sanitized JSON forwarded to Sentry logs, and request IDs follow queued mail through the envelope. `src/start.ts` also re-adds CSRF protection because a custom start file disables TanStack Start's default.
- Routes are file-based in `src/routes`; the public landing sits under `src/routes/_publicLayout/` and inherits nav and footer. Auth routes live under `_authLayout`, dashboard under `dashboard/_dashboardLayout`. Adding a page means adding one file.
- SEO/metadata: `plugins/metadata-plugin.ts` scans Vite's `public/` directory and exposes `virtual:metadata` (icons, manifest, OG/Twitter images, with dimensions). **Drop assets into `public/` with conventional names** rather than hand-writing tags; extend `plugins/metadata.d.ts` if you add a field. Routes call `pageMetadata({ ... })` or `globalMetadata()` from `#/lib/build-metadata`.
- No i18n: all visible strings are plain English. Do not add Paraglide/inlang or locale routing.
- There is no contact/contact-submission feature in this app. Do not re-add it.
- `src/styles.css` and `components.json` follow the Jorna Pharmacy dev theme (green primary, Geist font, `base-mira`). Shared boilerplate components use `brand`/`wrap`/`eyebrow` compatibility utilities appended at the bottom of `styles.css`; keep them if you touch tokens.
- Component folders: `ui/` (shadcn + magicui primitives), `fx/`, `motion/`, `sections/`, `shared/`, `providers/`.
