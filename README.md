# Jorna Pharmacy

Boilerplate for the Jorna Pharmacy project built with TanStack Start on Cloudflare Workers.

- **Owner:** Milon Chandra Day — <milon.chandra.dey.92@gmail.com>
- **Developer:** Saiful Islam — <saiful@mail.saifulislamrafi.com> — <https://saifulislamrafi.com>

## Features

- Authentication (Better Auth) with email verification, password reset, session management and Cloudflare Turnstile
- Role-based dashboard for users, roles & permissions, profile and sessions
- Queue-based transactional auth email via Cloudflare Queues
- Email through `worker-mailer` using Gmail SMTP (no Resend)
- English only — no translation/i18n layer
- oRPC API layer, Drizzle ORM on Cloudflare D1, rate limiting
- SEO routes (`sitemap.xml`, `robots.txt`, `site.webmanifest`) driven by `plugins/metadata-plugin.ts`
- Storybook and Vitest suites (jsdom + browser)

## Tech Stack

- **Framework:** TanStack Start, TanStack Router, TanStack Query, React 19
- **Runtime:** Cloudflare Workers (`@cloudflare/vite-plugin`, `cf` CLI)
- **Styling/UI:** Tailwind CSS v4, shadcn-style components on Base UI, Motion
- **Data:** Drizzle ORM + Cloudflare D1, Drizzle migrations
- **API:** oRPC
- **Auth:** Better Auth
- **Email:** worker-mailer (Gmail SMTP), React Email
- **Tooling:** Vite, TypeScript, ESLint, Prettier, Vitest, Storybook, Husky + commitlint

## Prerequisites

- Node.js `26.13.1` (see `.nvmrc`)
- pnpm (v11)
- Playwright Chromium for tests: `pnpm exec playwright install chromium`
- A Gmail account with 2-Step Verification enabled and an App Password for SMTP

## Getting Started

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create your local env file from `.env.example` and fill in required values:

   ```bash
   cp .env.example .env.development.local
   ```

   `VITE_SITE_URL` is required (validated as a URL by `src/lib/env.ts`). Set `SKIP_ENV_VALIDATION=true` to bypass validation.

3. Apply the local D1 schema and seed data:

   ```bash
   pnpm db:migrate:local
   pnpm db:seed:local
   ```

4. Start the dev server:

   ```bash
   pnpm dev
   ```

   The app runs at `http://localhost:3000`. `src/routeTree.gen.ts` is generated on startup.

5. Optional email preview:

   ```bash
   pnpm email:dev       # React Email preview on :8088
   ```

## Email (Gmail SMTP)

Mail is sent with [`worker-mailer`](https://github.com/zou-yu/worker-mailer) over Cloudflare TCP sockets.

- SMTP host: `smtp.gmail.com`, port `587`, STARTTLS (`secure: false`)
- `MAIL_USER`: `milon.chandra.dey.92@gmail.com`
- `MAIL_PASS`: a Gmail App Password, stored as a Worker secret (never committed)
- `VITE_SUPPORT_MAIL` / `VITE_SYSTEM_MAIL`: both must be `milon.chandra.dey.92@gmail.com` because Gmail only allows sending from the authenticated address
- For production, set secrets with `wrangler secret put MAIL_PASS` (and `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`)

## Environment Variables

Defined in `.env.example`, `cloudflare.config.ts` and `wrangler.jsonc`:

| Variable                                           | Purpose                                     |
| -------------------------------------------------- | ------------------------------------------- |
| `ENVIRONMENT` / `VITE_ENVIRONMENT`                 | `development` or `production`               |
| `VITE_SITE_URL`                                    | Public site URL (required)                  |
| `VITE_SUPPORT_MAIL` / `VITE_SYSTEM_MAIL`           | Support and system email addresses          |
| `MAIL_USER` / `MAIL_PASS`                          | Gmail SMTP username and App Password        |
| `BETTER_AUTH_SECRET`                               | Better Auth signing secret                  |
| `TRUSTED_ORIGINS` / `DOMAIN`                       | Auth trusted origins and cookie domain      |
| `VITE_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile keys (optional in dev) |

## Scripts

| Command                                                   | Description                                    |
| --------------------------------------------------------- | ---------------------------------------------- |
| `pnpm dev`                                                | Start Vite dev server on `:3000`               |
| `pnpm build`                                              | Production build (also regenerates routes)     |
| `pnpm preview`                                            | Build and preview on `:4173`                   |
| `pnpm typecheck`                                          | TypeScript check (`tsc --noEmit`)              |
| `pnpm lint` / `pnpm lint:fix`                             | ESLint                                         |
| `pnpm check` / `pnpm format`                              | Prettier check / write + ESLint fix            |
| `pnpm test`                                               | Run Vitest suites                              |
| `pnpm test:watch` / `pnpm test:ui` / `pnpm test:coverage` | Vitest watch, UI, coverage                     |
| `pnpm storybook:dev` / `pnpm storybook:build`             | Storybook on `:6006`                           |
| `pnpm db:generate`                                        | Generate Drizzle migrations                    |
| `pnpm db:migrate:local` / `pnpm db:migrate:prod`          | Apply D1 migrations                            |
| `pnpm db:seed:local` / `pnpm db:seed:prod`                | Seed local/production D1                       |
| `pnpm db:generate:full`                                   | Generate Drizzle migration + DBML + SQL schema |
| `pnpm cf-typegen`                                         | Generate Worker binding types                  |
| `pnpm deploy:prod`                                        | Build in production mode and deploy with `cf`  |
| `pnpm commit`                                             | Commitizen commit prompt                       |

## Project Structure

```text
src/
  routes/            File-based routes (public pages, auth, dashboard, API)
  components/        UI primitives, effects, motion, sections, shared, providers
  features/          Domain features: auth, role, user
  oRPC/              oRPC router, contracts, middleware, handlers
  db/                Drizzle schemas, clients, seeds, generators
  mail/              worker-mailer Gmail transport, templates, queue consumer/producer
  lib/               Env, logger, metadata, Turnstile, query, zod schemas
  server.ts          Request entrypoint + mail queue consumer
plugins/             Vite metadata plugin (icons, manifest, OG/Twitter images)
migrations/          Drizzle SQL migrations
public/              Static assets and metadata images
```

## Database

Schemas live in `src/db/schemas` and are managed with Drizzle Kit (SQLite dialect) against Cloudflare D1. `cloudflare.config.ts` is the deployment source of truth; `wrangler.jsonc` mirrors bindings for Wrangler-based scripts and typegen.

```bash
pnpm db:generate        # create migration from schema changes
pnpm db:migrate:local   # apply migrations to local D1
pnpm db:seed:local      # seed local data
```

## Deployment

| Environment | Worker        | URL                                              | D1 database                                                       |
| ----------- | ------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| Production  | `web`         | `https://web.jorna-pharmacy.workers.dev`         | `jornapharmacy-db` (`ab3d3c70-07b0-47e4-991e-2a9460e069a3`)       |
| Staging     | `web-staging` | `https://web-staging.jorna-pharmacy.workers.dev` | `jornapharmacy-db-stage` (`01c002c3-f105-4444-9746-e4783c033335`) |
| Local       | `web`         | `http://localhost:3000`                          | `jornapharmacy-db-local`                                          |

```bash
pnpm deploy:prod        # cf deploy (production mode)
pnpm deploy:stage       # cf deploy --mode staging
pnpm db:migrate:prod    # apply migrations to jornapharmacy-db
pnpm db:migrate:stage   # apply migrations to jornapharmacy-db-stage
pnpm db:seed:prod       # seed roles/permissions in production
pnpm db:seed:stage      # seed roles/permissions in staging
```

GitHub Actions (`.github/workflows/ci-cd.yml`) runs install, typecheck, lint, tests, and build on every PR/push, then on `main` migrates and deploys staging (`pnpm db:migrate:stage`, `pnpm deploy:stage`) and deploys production (`pnpm deploy:prod`).

Required CI secrets: `MAIL_PASS`, `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_STAGING_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

See `AGENTS.md` for additional project conventions and gotchas.
