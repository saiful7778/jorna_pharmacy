# Jorna Pharmacy

Pharmacy management system for Jorna Pharmacy — inventory, sales, purchases, customers, suppliers and daily finances in one private workspace. Built with TanStack Start (SSR) on Cloudflare Workers.

- **Live:** <https://web.jorna-pharmacy.workers.dev>
- **Staging:** <https://web-staging.jorna-pharmacy.workers.dev>
- **Owner:** Milon Chandra Day — <milon.chandra.dey.92@gmail.com>
- **Developer:** Saiful Islam — <saiful@mail.saifulislamrafi.com> — <https://saifulislamrafi.com>
- **License:** Proprietary / all rights reserved — see [LICENSE](./LICENSE)
- **Code of Conduct:** Contributor Covenant 2.1 — see [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)

## Features

### Operations

- **Overview dashboard** — sales, purchase and payment summaries, KPIs, quick actions and a sales trend chart.
- **Medicines & inventory** — medicine catalogue (generic name, strength, company, type, base unit, rack location, minimum stock) with batch-level stock from purchases. Alerts for low stock and batches that are expired or expiring within 4 months.
- **Sales** — sale records tied to specific purchase batches, optional customer, subtotal/discount/total/paid amounts, due tracking, soft delete with a recycle bin (restore/delete permanently), and reserved sequential invoice numbers that stay unique across concurrent sales.
- **Customers** — customer directory with balances, sales history and payment records (payments can be linked to a sale or collected against a general due).
- **Suppliers (companies) & purchases** — company directory, purchases with invoice numbers, batch items (cost price, sell price, expiry date, quantities), supplier payments and purchase returns in the schema, plus recycle-bin restore/delete for purchases.
- **Finance** — expenses by category (electricity, rent, packing, transport, etc.) and daily/period sale closings with opening cash, cash received, total sales, expenses, salary, remaining amount and counted cash.
- **Access control** — user administration (create, ban, impersonate, change role, reset password), roles & permissions management, profile and settings (update password, active sessions).
- **Auth** — Better Auth email/password with email verification, password reset, password policy, session/device tracking, user activity events (login, logout, failed login, password change/reset, new device) and role-based dashboard access.

### Platform

- Queue-based transactional email via Cloudflare Queues and `worker-mailer` over Gmail SMTP (no Resend)
- English only — no translation/i18n layer
- oRPC API layer, Drizzle ORM on Cloudflare D1, rate limiting and security headers
- Sentry error tracking, traces and structured JSON logs with request IDs
- Turnstile bot protection and Have I Been Pwned password checks in production
- SEO routes (`sitemap.xml`, `robots.txt`, `site.webmanifest`) driven by `plugins/metadata-plugin.ts`
- Storybook and Vitest suites (jsdom unit tests, Workers runtime tests and browser tests)

## Tech Stack

- **Framework:** TanStack Start, TanStack Router, TanStack Query, React 19
- **Runtime:** Cloudflare Workers (`@cloudflare/vite-plugin`, `cf` CLI), Cloudflare D1, Queues, Rate Limiting
- **Styling/UI:** Tailwind CSS v4, shadcn-style components on Base UI, Motion, Recharts
- **Data:** Drizzle ORM + Cloudflare D1, Drizzle migrations, drizzle-zod
- **API:** oRPC
- **Auth:** Better Auth (admin, captcha/Turnstile and Have I Been Pwned plugins in production)
- **Email:** worker-mailer (Gmail SMTP), React Email
- **Observability:** Sentry (`@sentry/cloudflare`, `@sentry/tanstackstart-react`), pino logger
- **Tooling:** Vite, TypeScript, ESLint, Prettier, Vitest, Storybook, Husky + commitlint, commitizen

## Architecture

```text
Browser
  │
  ▼
Cloudflare Worker — src/server.ts
  ├─ rate limiting (60 req / 60 s per IP, subresources skipped)
  ├─ security headers + request ID context
  ├─ Sentry wrapper (enabled when SENTRY_DSN is set)
  └─ TanStack Start fetch handler (src/start.ts adds CSRF + Sentry middleware)
       ├─ File-based routes (SSR)
       │    ├─ public landing (prerendered at build)
       │    ├─ auth pages (+ /api/auth/* → Better Auth)
       │    └─ dashboard pages (SSR, session-protected)
       ├─ Server functions / route handlers
       └─ oRPC API /api/rpc/* → procedures → Drizzle → D1
  │
  └─ MAIL_QUEUE (Cloudflare Queue: mail-queue / mail-queue-staging)
       └─ queue consumer → MailQueueProcessor → worker-mailer → smtp.gmail.com:587
```

### Request lifecycle

`src/server.ts` is the Worker entrypoint. It wraps the TanStack Start handler with rate limiting and security headers, runs every request inside a request-ID context (`src/lib/request-context.ts`) and worker-env context (`src/lib/worker-env.ts`), logs structured `request.completed` / `request.failed` events, and exports both the `fetch` and `queue` handlers.

The `queue` handler only processes known mail queues (`mail-queue`, `mail-queue-staging`) via `bindMailQueue(...).handleBatch`.

### Routes & layouts

Routes are file-based in `src/routes`:

- `__root.tsx` — root document, providers, metadata
- `_publicLayout/` — public landing (`/`), inherits nav/footer and is prerendered
- `_authLayout/` — sign-in, sign-up, forgot-password, reset-password, auth-error (redirects signed-in users to `/dashboard`)
- `dashboard/_dashboardLayout/` — dashboard pages: overview, medicines, sales, customers, companies, purchases, expenses, sale-closings, settings (profile, password, sessions), profile; admin pages live under `(admin)/` (users, roles)
- `api/auth.$.ts` — Better Auth handler
- `api/rpc.$.ts` — oRPC handler at `/api/rpc`
- `sitemap.xml.ts`, `robots.txt.ts`, `site.webmanifest.ts` — SEO/metadata endpoints

### API layer (oRPC)

Each domain feature under `src/features/<feature>/api/` follows the same pattern:

- `*.contract.ts` — typed oRPC contract with zod schemas
- `*.procedure.ts` — procedure implementation using `implement(...)`, auth/error middleware and permission checks
- `*.router.ts` — router assembled from procedures
- `*.api.hook.ts` / `*.contract.ts` — TanStack Query hooks for the UI

Routers are mounted in `src/oRPC/orpc.router.ts` under `user`, `role`, `customer`, `sale`, `medicine`, `company`, `purchase`, `saleClosing` and `expense`. Procedures return `apiResponse(...)` payloads; `authMiddleware` populates user/session/roles/permissions and `userPermissionMiddleware` enforces resource/action permissions. Errors are formatted by `error.middleware.ts` / `formatOrpcError.ts`.

### Data layer

Drizzle ORM (SQLite dialect) targets the D1 binding `DB`. Schemas live in `src/db/schemas`:

- **Auth & audit:** `users`, `accounts`, `sessions`, `verifications`, `user_devices`, `user_sessions`, `user_events`
- **Roles & permissions:** `roles`, `permissions`, `role_permissions`, `user_roles`
- **Inventory:** `medicines`, `companies`, `purchases`, `purchase_items`, `purchase_returns`, `purchase_return_items`
- **Sales:** `customers`, `sales`, `sale_items`, `sale_invoices`, `customer_payments`
- **Finance:** `expenses`, `sale_closings`, `company_payments`
- **Email log:** `email_threads`, `emails`, `email_recipients`, `email_attachments`
- **Notifications (schema only):** `notifications`, `notification_settings`, `push_subscriptions`

Conventions: UUID text primary keys, millisecond integer timestamps, money as SQLite `real`, soft delete (`deleted_at`, `deleted_by`) on core business records, foreign keys with explicit delete behavior and indexes/checks in migrations.

### Authentication & permissions

- **Auth server:** `src/features/auth/auth.server.ts` / `auth.server-config.ts` configure Better Auth with the Drizzle adapter and plugins: admin (custom access control), Turnstile captcha and Have I Been Pwned (production only).
- **Email verification is required** (`requireEmailVerification: true`), verification and reset tokens expire in 1 hour, password length is constrained and a shared password policy is enforced on password changes.
- **Sessions & devices:** login upserts a device fingerprint (`user_devices`), records a `user_sessions` row and `user_events` audit entry, and sends a new-device warning email in production.
- **Roles:** `USER`, `EMPLOYEE`, `ADMIN`, `SUPER_ADMIN`; new users receive `USER` automatically. Better Auth admin roles cover user/session administration; business permissions (`system`/`self` levels over resources such as `sale`, `medicine`, `customer`, `company`, `expense`, `report`, etc., with actions `create`, `read`, `list`, `update`, `delete`, `manage`, `export`) are seeded and enforced in oRPC procedures (`hasPermission` in `src/features/auth/permission.ts`).
- **Turnstile** is skipped in development and enforced in production on sign-up/sign-in.

### Mail pipeline

1. `MailService` (React Email templates) renders HTML + plain text and calls `QueueMailService.sendMail`.
2. The outbound email and its thread are persisted in D1 (`emails`, `email_threads`), then an envelope (`version`, `emailId`, `threadId`, `isSystemMail`, `queuedAt`, optional `requestId`) is sent to `MAIL_QUEUE`.
3. The Worker queue consumer parses the envelope, sends through `worker-mailer` (Gmail SMTP `smtp.gmail.com:587`, STARTTLS), advances the email status (`sent`/`failed`) and acks or retries the message. Status transitions only move forward, so retries never overwrite a delivered mail, and already-sent mails are skipped.
4. The originating request ID travels in the envelope so queue logs correlate with the request (`src/server.ts`, `src/mail/consumer/mailQueue.consumer.ts`).

Template previews use `pnpm email:dev` (port 8088). Templates live in `src/mail/templates`.

### Observability, logging & security

- **Sentry:** wraps the Worker (`@sentry/cloudflare`) and the TanStack Start handler/functions (`@sentry/tanstackstart-react`). Disabled when `SENTRY_DSN` is unset. Browser DSN via `VITE_SENTRY_DSN`; source map upload during build uses `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` and deletes maps after upload.
- **Logging:** pino-based JSON logger in `src/logger`, writing to console and forwarding sanitized logs to Sentry logs. Request IDs are propagated with `AsyncLocalStorage` (`src/lib/request-context.ts`).
- **Rate limiting:** Cloudflare Rate Limiting binding `RATE_LIMITER` (60 requests per 60 seconds per IP, namespaces `1001`/`1002` for prod/staging), skipped for subresource requests and loopback (build prerender).
- **Security headers:** HSTS, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` and a minimal CSP (`frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'`).
- **CSRF:** `src/start.ts` re-adds TanStack Start CSRF middleware for server functions alongside Sentry middleware.

### Metadata & SEO

`plugins/metadata-plugin.ts` scans `public/` at build time and exposes `virtual:metadata` (icons, manifest, OG/Twitter images with dimensions, cache-busted URLs). Drop conventional assets into `public/` rather than hand-writing tags. Routes call `globalMetadata()` / `pageMetadata(...)` / `privatePageMetadata(...)` from `#/lib/build-metadata.ts`; JSON-LD helpers live in `#/lib/json-ld.ts`, and `src/lib/sitemap.ts` / `robots.ts` power the SEO routes.

### UI & styling

- Tailwind CSS v4 with design tokens in `@theme` / `:root` in `src/styles.css` (green primary, Geist and JetBrains Mono fonts via Fontsource, `base-mira` style in `components.json`). No `tailwind.config.*`.
- shadcn-style primitives on Base UI (`@base-ui/react`) plus shared components in `src/components`: `ui/` primitives, `fx/`, `motion/`, `sections/`, `shared/`, `providers/`, `dashboard-shell/`, `data-table/`, `form-fields/`, `dev-panel/`, `time-range-filter/`, `tanstack-query/`.
- Forms use react-hook-form + zod; data fetching uses TanStack Query with oRPC utilities; light client state in zustand (`auth`, `setting`); charts via Recharts; toasts via `react-hot-toast`.

## Prerequisites

- Node.js `26.13.1` (see `.nvmrc`)
- pnpm (v11)
- Playwright Chromium for tests: `pnpm exec playwright install chromium`
- A Gmail account with 2-Step Verification enabled and an App Password for SMTP (production/email testing)

## Getting Started

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create your local env file from `.env.example` and fill in required values:

   ```bash
   cp .env.example .env.development.local
   ```

   `.env.example` lists the secrets only (`MAIL_PASS`, `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`, optional Sentry DSNs). Other variables (`VITE_SITE_URL`, mail addresses, `ENVIRONMENT`, etc.) come from `cloudflare.config.ts` / `wrangler.jsonc`. `VITE_SITE_URL` is required (validated as a URL by `src/lib/env.ts`); set `SKIP_ENV_VALIDATION=true` to bypass validation.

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

### Local seeded accounts

The dev seed clears local data and creates sample pharmacy data plus these accounts (password `12345678`):

| Role        | Email                 |
| ----------- | --------------------- |
| User        | `user@mail.com`       |
| Employee    | `employee@mail.com`   |
| Admin       | `admin@mail.com`      |
| Super Admin | `superadmin@mail.com` |

Stage seeding creates default users/roles/permissions; production seeding creates roles, permissions and their mappings only (no sample users or business data).

## Environment Variables

Defined in `.env.example`, `cloudflare.config.ts` and `wrangler.jsonc`:

| Variable                                              | Purpose                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------ |
| `ENVIRONMENT` / `VITE_ENVIRONMENT`                    | `development`, `staging` or `production`                           |
| `VITE_SITE_URL`                                       | Public site URL (required)                                         |
| `VITE_SUPPORT_MAIL` / `VITE_SYSTEM_MAIL`              | Support and system email addresses                                 |
| `MAIL_USER` / `MAIL_PASS`                             | Gmail SMTP username and App Password (secret)                      |
| `BETTER_AUTH_SECRET`                                  | Better Auth signing secret (secret)                                |
| `TRUSTED_ORIGINS` / `DOMAIN`                          | Auth trusted origins and cookie domain                             |
| `VITE_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY`    | Cloudflare Turnstile keys (skipped in development; secret in prod) |
| `LOG_LEVEL`                                           | Logger level (`info` dev/staging, `warn` production)               |
| `SENTRY_DSN` / `VITE_SENTRY_DSN`                      | Optional server/browser Sentry DSNs (Sentry stays off when unset)  |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | Build-time Sentry source map upload (optional)                     |
| `SKIP_ENV_VALIDATION`                                 | Set `true` to bypass env validation                                |

## Email (Gmail SMTP)

Mail is sent with [`worker-mailer`](https://github.com/zou-yu/worker-mailer) over Cloudflare TCP sockets.

- SMTP host: `smtp.gmail.com`, port `587`, STARTTLS (`secure: false`)
- `MAIL_USER`: `milon.chandra.dey.92@gmail.com`
- `MAIL_PASS`: a Gmail App Password, stored as a Worker secret (never committed)
- `VITE_SUPPORT_MAIL` / `VITE_SYSTEM_MAIL`: both must be `milon.chandra.dey.92@gmail.com` because Gmail only allows sending from the authenticated address
- For production, set secrets with `wrangler secret put MAIL_PASS` (and `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`)

Templates include welcome, email verification, password reset/changed, new device login, account locked, suspicious login, role changed and notifications.

## Scripts

| Command                                                                    | Description                                                 |
| -------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                                                                 | Start Vite dev server on `:3000`                            |
| `pnpm build`                                                               | Production build (also regenerates routes)                  |
| `pnpm preview`                                                             | Build and preview on `:4173`                                |
| `pnpm generate-routes`                                                     | Alias for `vite build` (regenerates route tree)             |
| `pnpm typecheck`                                                           | TypeScript check (`tsc --noEmit`)                           |
| `pnpm lint` / `pnpm lint:fix`                                              | ESLint                                                      |
| `pnpm check` / `pnpm format`                                               | Prettier check / write + ESLint fix                         |
| `pnpm test`                                                                | Run Vitest suites (dom, worker, storybook)                  |
| `pnpm test:watch` / `pnpm test:ui` / `pnpm test:coverage`                  | Vitest watch, UI, coverage                                  |
| `pnpm storybook:dev` / `pnpm storybook:build`                              | Storybook on `:6006` / static build                         |
| `pnpm email:dev`                                                           | React Email preview on `:8088`                              |
| `pnpm db:generate`                                                         | Generate Drizzle migrations                                 |
| `pnpm db:generate:dbml` / `pnpm db:generate:sql`                           | Generate `schema.dbml` / `full-schema.sql`                  |
| `pnpm db:generate:full`                                                    | Generate Drizzle migration + DBML + SQL schema              |
| `pnpm db:migrate:local` / `pnpm db:migrate:stage` / `pnpm db:migrate:prod` | Apply D1 migrations to local/staging/production             |
| `pnpm db:seed:local` / `pnpm db:seed:stage` / `pnpm db:seed:prod`          | Seed local/staging/production D1                            |
| `pnpm cf-typegen`                                                          | Generate Worker binding types (`worker-configuration.d.ts`) |
| `pnpm deploy:prod`                                                         | Build in production mode and deploy with `cf`               |
| `pnpm deploy:stage`                                                        | Build in staging mode and deploy with `cf`                  |
| `pnpm commit`                                                              | Commitizen commit prompt                                    |

## Project Structure

```text
src/
  routes/            File-based routes (public, auth, dashboard, API, SEO files)
  components/        UI primitives and composition: ui/, fx/, motion/, sections/,
                     shared/, providers/, dashboard-shell/, data-table/,
                     dev-panel/, form-fields/, time-range-filter/, tanstack-query/
  features/          Domain features: auth, user, role, medicine, company, purchase,
                     customer, sale, sale-closings, expense, dashboard
  oRPC/              oRPC base, contracts, procedures, middleware, handler, router
  db/                Drizzle schemas, clients, seeds, generators, utils
  mail/              worker-mailer transport, React Email templates, services,
                     producer/consumer for the mail queue
  lib/               Env, logger, metadata/json-ld, Turnstile, rate limit,
                     security headers, request context, Sentry config, query utils
  logger/            pino logger + Sentry log destination
  constant/          App constants, roles/labels, breadcrumb config, API messages
  helpers/ hooks/ utils/ types/ zustand/ assets/
  start.ts           TanStack Start middleware: Sentry + CSRF
  server.ts          Worker entrypoint + mail queue consumer
plugins/             Vite metadata plugin (icons, manifest, OG/Twitter images)
migrations/          Drizzle SQL migrations + meta snapshots
public/              Static assets and metadata images
test/                Vitest jsdom setup
schema.dbml          Generated DBML schema
full-schema.sql      Generated full SQL schema
```

## Database

Schemas live in `src/db/schemas` and are managed with Drizzle Kit (SQLite dialect) against Cloudflare D1. `cloudflare.config.ts` is the deployment source of truth; `wrangler.jsonc` mirrors bindings for Wrangler-based scripts and typegen.

```bash
pnpm db:generate        # create migration from schema changes
pnpm db:migrate:local   # apply migrations to local D1
pnpm db:seed:local      # seed local sample data
pnpm db:generate:full   # migrations + schema.dbml + full-schema.sql
```

- Schema changes flow through `pnpm db:generate` and a new `migrations/*.sql`; never edit applied migrations.
- Seed entrypoints live in `src/db/seed`: `dev-seed/` (sample data + default users), `stage-seed/` (roles/permissions/users), `prod-seed/` (roles/permissions only).
- Referential integrity is enforced in SQLite with foreign keys, checks, unique and composite indexes; money values are stored as SQLite reals and timestamps as milliseconds since epoch.
- `schema.dbml` and `full-schema.sql` are generated documentation artifacts; regenerate them after schema changes.

## Testing

- **Dom/unit tests:** `src/**/*.test.ts` and `*.test.tsx` run in jsdom (`vitest.config.ts`, project `dom`, setup in `test/setup.ts`).
- **Workers runtime tests:** `src/**/*.worker.test.ts` run in workerd via `@cloudflare/vitest-plugin` (`cloudflareTest({ config: true })`).
- **Storybook browser tests:** the `storybook` Vitest project runs stories/a11y checks in Chromium via Playwright.
- Install browsers once: `pnpm exec playwright install chromium`.
- Run a subset: `pnpm exec vitest run <path>`.
- Coverage uses Istanbul (`pnpm test:coverage`), covering `src/**/*.{ts,tsx}` except tests and generated route tree.
- Co-locate tests with the feature they cover; see `*.procedure.test.ts`, `*Resolver.test.ts`, `*.schema.test.ts`, `metadata.test.ts`, `security-headers.test.ts` and `mail/templates/templates.test.tsx`.

## Deployment

| Environment | Worker        | Live URL                                         | D1 database                                                       |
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
pnpm db:seed:stage      # seed roles/permissions/users in staging
```

Cloudflare bindings and vars are defined in `cloudflare.config.ts` per mode (`production`, `staging`, default/development); `wrangler.jsonc` must be kept in sync for local tooling. Bindings include D1 `DB`, Queue producer/consumer `MAIL_QUEUE` (`mail-queue` / `mail-queue-staging`), Rate Limiting `RATE_LIMITER`, and observability settings.

### CI/CD

GitHub Actions (`.github/workflows/ci-cd.yml`):

- **CI** runs on every pull request and push to `main`/`dev` (and manual dispatch): install (`pnpm install --frozen-lockfile`), `pnpm typecheck`, `pnpm lint`, Playwright Chromium install, `pnpm test`, `pnpm build`.
- **Deploy** runs after CI passes:
  - push to `dev` → `pnpm deploy:stage` using `CLOUDFLARE_STAGING_API_TOKEN` and staging env vars.
  - push to `main` → `pnpm deploy:prod` using `CLOUDFLARE_API_TOKEN`.
- Migrations and seeds are **not** run by the workflow; apply them manually with `pnpm db:migrate:prod` / `pnpm db:migrate:stage` (and seeds as needed) before or after deploying schema changes.

Required CI secrets: `MAIL_PASS`, `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_STAGING_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

## Contributing

- Read `AGENTS.md` for project conventions, gotchas and architecture rules before changing code.
- Use pnpm only; do not switch package managers.
- Before opening a PR, run:

  ```bash
  pnpm typecheck && pnpm lint && pnpm check
  ```

  Add `pnpm build` when changing routing, `vite.config.ts` or `plugins/`.

- Commits use Conventional Commits via commitlint; commit with `pnpm commit` (commitizen) or a conventional message.
- Pre-commit runs Husky + lint-staged: Prettier then `eslint --max-warnings 0` on staged `src/**/*.{ts,tsx}`.

## Code of Conduct

All contributors and participants are expected to follow [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) (Contributor Covenant 2.1). Report concerns to <milon.chandra.dey.92@gmail.com>.

## License

This project is proprietary software. Copyright (c) 2026 Milon Chandra Day. All rights reserved. See [LICENSE](./LICENSE) for details. No copying, modification, distribution or sublicensing is granted without prior written permission.
