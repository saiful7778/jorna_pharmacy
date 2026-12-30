# jorna-pharmacy

Pharmacy management system for Jorna Pharmacy. TanStack Start (SSR) on Cloudflare Workers, React 19, Tailwind v4, Drizzle on D1, oRPC, Better Auth dashboard. English only — no translation layer. Email uses `worker-mailer` over Gmail SMTP.

- **Live:** https://web.jorna-pharmacy.workers.dev
- **Staging:** https://web-staging.jorna-pharmacy.workers.dev
- **Owner:** Milon Chandra Day — milon.chandra.dey.92@gmail.com
- **Developer:** Saiful Islam — saiful@mail.saifulislamrafi.com — https://saifulislamrafi.com
- **License:** proprietary / all rights reserved (`LICENSE`; `package.json` points to it with `SEE LICENSE IN LICENSE`)
- **Code of Conduct:** `CODE_OF_CONDUCT.md`, contact milon.chandra.dey.92@gmail.com

Package manager is **pnpm** only (`pnpm-lock.yaml`, `pnpm-workspace.yaml`).

## Commands

```bash
pnpm dev           # vite dev on :3000; regenerates routeTree.gen.ts
pnpm build         # vite build -> .cloudflare/output (verify routing/plugin changes)
pnpm preview       # build + vite preview on :4173
pnpm typecheck     # tsc --noEmit
pnpm lint          # eslint
pnpm lint:fix      # eslint --fix
pnpm check         # prettier --check on src/**/*.{ts,tsx}
pnpm format        # prettier --write + eslint --fix
pnpm storybook:dev # :6006, framework @storybook/tanstack-react
pnpm email:dev     # React Email preview on :8088
pnpm test          # vitest run (dom + worker + storybook projects)
pnpm deploy:prod   # vite build --mode production && cf deploy --prebuilt --mode production
pnpm deploy:stage  # vite build --mode staging && cf deploy --prebuilt --mode staging
pnpm db:generate   # drizzle-kit generate -> migrations/*.sql
pnpm db:generate:full # generate + schema.dbml + full-schema.sql
pnpm db:migrate:local # apply migrations to local D1
pnpm db:migrate:stage # apply migrations to staging D1
pnpm db:migrate:prod  # apply migrations to production D1
pnpm db:seed:local / db:seed:stage / db:seed:prod
pnpm cf-typegen    # regenerate worker-configuration.d.ts
pnpm commit        # commitizen prompt (conventional commits)
```

Verify with `pnpm typecheck && pnpm lint && pnpm check` before claiming work is done; add `pnpm build` when you touched routing, `vite.config.ts`, or `plugins/`.

`pnpm generate-routes` is just an alias for `vite build` — there is no separate route-generation step to run.

## Testing

- **Dom/unit tests:** `src/**/*.test.ts` and `*.test.tsx` run in the `dom` Vitest project (jsdom, `vitest.config.ts`); `test/setup.ts` loads `@testing-library/jest-dom`. Co-locate tests next to the code: `*.procedure.test.ts`, `*Resolver.test.ts`, `*.schema.test.ts`, etc.
- **Workers runtime tests:** `src/**/*.worker.test.ts` run in workerd via `@cloudflare/vitest-plugin` (`cloudflareTest({ config: true })` in `vitest.config.ts`).
- **Storybook project:** browser smoke/a11y tests over stories in Chromium via Playwright.
- `pnpm test` needs Playwright browsers: `pnpm exec playwright install chromium`.
- Focused run: `pnpm exec vitest run <path>`.
- Coverage (`pnpm test:coverage`) uses Istanbul over `src/**/*.{ts,tsx}`, excluding tests and `src/routeTree.gen.ts`.
- Non-trivial logic (API procedures, resolvers, money/due comparisons, expiry state, mail queue/status transitions, security headers, metadata/sitemap/robots) should keep or add a small test. Trivial edits need none.

## Gotchas

- Import aliases are `#/*` → `src/*`. There is **no `@/` alias**, despite what shadcn docs show; `components.json` uses `#/` everywhere.
- Generated, never edit: `src/routeTree.gen.ts`, `worker-configuration.d.ts` (`pnpm cf-typegen`), `.cloudflare/`, and generated schema docs `schema.dbml` / `full-schema.sql` (`pnpm db:generate:full`).
- Pre-commit runs husky + lint-staged: prettier, then `eslint --max-warnings 0` on staged `src/**/*.{ts,tsx}`. Fix or scope-disable any warnings before committing.
- Commit with `pnpm commit`; `.husky/commit-msg` enforces commitlint conventional commits.
- `VITE_SITE_URL` is required (`src/lib/env.ts` validates it as a URL). `.env.example` lists only the secrets (`MAIL_PASS`, `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`, optional Sentry DSNs); the remaining vars come from `cloudflare.config.ts` / `wrangler.jsonc`. `SKIP_ENV_VALIDATION=true` bypasses checks.
- Tailwind is v4: no `tailwind.config.*`. Design tokens live in `@theme` / `:root` in `src/styles.css` (green primary, Geist + JetBrains Mono, `base-mira` in `components.json`). Shared boilerplate uses `brand`/`wrap`/`eyebrow` compatibility utilities at the bottom of `styles.css`; keep them if you touch tokens.
- `cloudflare.config.ts` is the deploy truth (`main: src/server.ts`). `wrangler.jsonc` is kept only for the Wrangler-based scripts (`cf-typegen`, seed clients), so mirror name, entrypoint, bindings and compatibility changes there. Vite modes pick the branch:
  - `development` (`cf dev` / local) → local config: `web`, `http://localhost:3000`, D1 `jornapharmacy-db-local` (`00000000-0000-4000-8000-000000000000`), queue `mail-queue`, rate-limit namespace `1001`, log level `info`.
  - `production` (`cf build` / `cf deploy`) → `web`, `https://web.jorna-pharmacy.workers.dev`, D1 `jornapharmacy-db` (`ab3d3c70-07b0-47e4-991e-2a9460e069a3`), queue `mail-queue`, rate-limit namespace `1001`, log level `warn`.
  - `--mode staging` → `web-staging`, `https://web-staging.jorna-pharmacy.workers.dev`, D1 `jornapharmacy-db-stage` (`01c002c3-f105-4444-9746-e4783c033335`), queue `mail-queue-staging`, rate-limit namespace `1002`, log level `info`.
- `worker-mailer` talks to Gmail SMTP directly (`smtp.gmail.com:587`, STARTTLS). `MAIL_USER` is `milon.chandra.dey.92@gmail.com` and `MAIL_PASS` is a Gmail App Password secret. `VITE_SUPPORT_MAIL` / `VITE_SYSTEM_MAIL` must stay on the same Gmail address because Gmail only sends from the authenticated user. Never validate mail credentials at module import time (build/prerender have no secrets); the queue consumer passes Worker env into the transport.
- `VITE_TURNSTILE_SITE_KEY` is the managed widget sitekey (`jorna-pharmacy`); Turnstile stays skipped in development and is enforced on sign-up/sign-in in production (along with Have I Been Pwned password checks). `TURNSTILE_SECRET_KEY` lives in `.env.*.local` and as a Worker secret on `web` and `web-staging`.
- Public routes are prerendered at build (`vite.config.ts` `prerender.crawlLinks`, dashboard excluded). Do not add module-scope code that requires runtime DB, secrets or a browser request on public routes.
- Sentry is inactive when `SENTRY_DSN` is unset; `VITE_SENTRY_DSN` is the optional browser DSN. Source map upload reads `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` and deletes maps after upload.
- Rate limiting skips subresources and loopback IPs (`127.0.0.1`/`::1`) so `pnpm build` prerender doesn't exhaust a bucket; Cloudflare overwrites `cf-connecting-ip` at the edge.
- CI/CD deploy mapping (`.github/workflows/ci-cd.yml`): `dev` branch → staging deploy with `CLOUDFLARE_STAGING_API_TOKEN`; `main` branch → production deploy with `CLOUDFLARE_API_TOKEN`; PRs only run CI. The workflow does **not** run migrations or seeds — run them manually. Required secrets: `MAIL_PASS`, `BETTER_AUTH_SECRET`, `TURNSTILE_SECRET_KEY`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_STAGING_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.
- Seed scope: `dev-seed` clears data and generates sample business data + users; `stage-seed` seeds roles/permissions + default users; `prod-seed` seeds roles/permissions mappings only. Default local users (`user@mail.com`, `employee@mail.com`, `admin@mail.com`, `superadmin@mail.com`) use password `12345678`.
- Password policy: min/max length in Better Auth (6–20) plus `src/features/auth/passwordPolicy.ts`; production restricts compromised/weak passwords via `passwordField` and Have I Been Pwned.

## Architecture

- **Requests:** `src/server.ts` wraps the TanStack Start handler with rate limiting and security headers, logs `request.completed` / `request.failed`, and consumes the `mail-queue` / `mail-queue-staging` Cloudflare Queue for outbound mail. `src/start.ts` adds Sentry request/function middleware and TanStack Start CSRF middleware for server functions.
- **Observability:** Sentry wraps the Worker and TanStack Start handlers (`src/server.ts`, `src/start.ts`, `src/lib/sentry-config.ts`, Vite plugin in `vite.config.ts`). `SENTRY_DSN` is a Worker secret (off when unset). Server logs are pino JSON written to console and forwarded to Sentry logs (`src/logger`), sanitized, with request IDs propagated via `AsyncLocalStorage` (`src/lib/request-context.ts`) and carried through queued mail envelopes.
- **Security:** `src/lib/security-headers.ts` sets HSTS, nosniff, frame deny, referrer/permissions/COOP policies and a minimal CSP (no `script-src` yet because TanStack Start hydrates with inline scripts — `shortcut` noted in code). `src/lib/rate-limit.ts` uses the `RATE_LIMITER` binding (60 req / 60 s per IP).
- **Routes:** file-based in `src/routes`. Public landing sits under `src/routes/_publicLayout/` and inherits nav/footer; auth routes under `_authLayout` (redirect signed-in users to `/dashboard`); dashboard under `dashboard/_dashboardLayout` (admin-only pages in `(admin)/`); API handlers at `api/auth.$.ts` (Better Auth) and `api/rpc.$.ts` (oRPC at `/api/rpc`); SEO files `sitemap.xml.ts`, `robots.txt.ts`, `site.webmanifest.ts`. Adding a page means adding one file.
- **Domain features:** `src/features/{auth,user,role,medicine,company,purchase,customer,sale,sale-closings,expense,dashboard}`. Each feature has schema/validation helpers, `api/` contracts/procedures/routers/hooks and `components/`.
  - **Inventory:** medicines + purchase batches (`purchase_items` with batch no, expiry, cost/sell price, `qty_remaining`); sales reference a specific purchase batch. Expiry alert window is 4 months (`src/features/medicine/medicine.expiry.ts`), plus low-stock versus `minimumStock`.
  - **Sales:** `sale_invoices` reserves the lowest free sequential invoice number for 10 minutes (`src/features/sale/invoiceResolver.ts`) so concurrent sales never duplicate numbers; `sales`/`sale_items` store totals and per-batch prices/costs; customer payments can be linked to a sale or be general dues. Soft delete + recycle bin flow exists for sales/purchases (restore/delete permanently); `BIN_RETENTION_DAYS` is a UI/display constant.
  - **Purchases & suppliers:** companies, purchases with `company_invoice_no`, payments and purchase returns; purchase delete/restore APIs included.
  - **Finance:** expenses by category; `sale_closings` records period totals (opening cash, sales, expenses, salary, remaining, counted cash) via preview/create/details/list/stats procedures.
  - **Money:** amounts are SQLite `real` via `db_money`; UI/due checks use `BALANCE_EPSILON` / `DUE_EPSILON` (0.005) from `src/constant` — do not use exact float equality.
- **Auth & permissions:** Better Auth config in `src/features/auth/auth.server.ts` + `auth.server-config.ts`; Drizzle adapter over `users`, `accounts`, `sessions`, `verifications`. Email verification required, verification/reset tokens expire in 1 hour, cookie cache 5 minutes, device fingerprint (`user_devices`), session rows (`user_sessions`) and audit events (`user_events`) are recorded on login/logout/password events; new-device alert mail in non-dev. New users are assigned `USER` via the DB hook. Roles `USER`, `EMPLOYEE`, `ADMIN`, `SUPER_ADMIN`; business permissions are seeded in `src/db/seed/permission.seed.ts` / `rolePermission.seed.ts` and enforced in oRPC with `userPermissionMiddleware([...])` via `hasPermission` (`src/features/auth/permission.ts`). Admin access helpers live in `auth/access-control.ts`. Don't rely on hiding UI alone for authorization.
- **API conventions:** per feature, add `*.contract.ts` (zod + contract), `*.procedure.ts` (`implement(contract).$context<ORPCContext>().use(authMiddleware).use(errorMiddleware)`, then `userPermissionMiddleware`), `*.router.ts`, register in `src/oRPC/orpc.router.ts`, and `*.api.hook.ts` for TanStack Query clients. Responses use `apiResponse(...)` / `ApiResponseJson(...)`; errors go through `error.middleware.ts` and `formatOrpcError.ts`. Business resources/actions are enums in `src/db/schemas/enums/enum-values.ts`; add new resources/actions there and seed matching permissions.
- **Data:** Drizzle SQLite schemas in `src/db/schemas` (tables under `table/`, enums under `enums/`, relations + drizzle-zod schemas alongside tables). Conventions: UUID text ids via `db_id`, ms timestamps, real money, soft delete fields on core records, explicit FK actions/checks/indexes; migrations in `migrations/` via `pnpm db:generate` (never hand-edit applied migrations; `migrations/meta/` is generated). Seeding lives in `src/db/seed` with `clearAll`/fixtures for dev and role/permission seeds for stage/prod. `src/db/generators` produce `schema.dbml` and `full-schema.sql`.
- **Mail:** `MailService` (`src/mail/services/mail.service.tsx`) renders React Email templates (`src/mail/templates`), `QueueMailService` persists `email_threads` + `emails` records then enqueues an envelope (`version`, `emailId`, `threadId`, `isSystemMail`, `queuedAt`, optional `requestId`) on `MAIL_QUEUE`; the Worker queue consumer (`src/mail/consumer`, `src/mail/mailQueue.binding.ts`) processes messages with `worker-mailer` Gmail SMTP (`src/mail/transport`), advances statuses monotonically (`src/mail/mailStatus.ts`, retries never move a mail backwards), acks sent/invalid messages and retries failures. Don't send mail synchronously from requests; go through the queue service. `pnpm email:dev` previews templates.
- **SEO/metadata:** `plugins/metadata-plugin.ts` scans Vite's `public/` directory and exposes `virtual:metadata` (icons, manifest, OG/Twitter images with dimensions, cache-busting). **Drop assets into `public/` with conventional names** rather than hand-writing tags; extend `plugins/metadata.d.ts` if you add a field. Routes call `pageMetadata({ ... })`, `globalMetadata()` or `privatePageMetadata(...)` from `#/lib/build-metadata`; JSON-LD helpers in `#/lib/json-ld`; sitemap/robots builders in `src/lib/sitemap.ts` / `robots.ts`.
- **UI:** Tailwind v4 tokens in `src/styles.css`; shadcn-style components on Base UI (`@base-ui/react`) + shared components in `src/components`: `ui/`, `fx/`, `motion/`, `sections/`, `shared/`, `providers/`, `dashboard-shell/`, `data-table/`, `dev-panel/`, `form-fields/`, `time-range-filter/`, `tanstack-query/`. Forms use react-hook-form + zod; server state via TanStack Query + oRPC utilities; small client state in zustand (`auth`, `setting`); charts Recharts; toasts `react-hot-toast`.
- **Testing setup:** see Testing above. `pnpm test` runs dom, worker and storybook projects; Storybook uses `@storybook/tanstack-react` in `.storybook/`.
- **No i18n:** all visible strings are plain English. Do not add Paraglide/inlang or locale routing.
- **No contact feature:** there is no contact/contact-submission feature in this app. Do not re-add it.
- **Docs:** keep `README.md` (user/operator-facing) and `AGENTS.md` (agent/contributor-facing) in sync when changing commands, env vars, bindings, routes, domain behavior or deployment. This repo's docs are the source of truth for setup; verify commands against `package.json` rather than trusting old notes.
