import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig((ctx) => {
  switch (ctx.mode) {
    case "production": {
      return {
        worker: {
          name: "web",
          compatibilityDate: "2026-11-17",
          compatibilityFlags: ["nodejs_compat"],
          entrypoint: "src/server.ts",
          assets: { htmlHandling: "drop-trailing-slash" },
          workersDev: true,
          observability: {
            enabled: true,
            logs: { enabled: true, headSamplingRate: 1 },
            traces: { enabled: true, headSamplingRate: 0.1 },
            issues: { enabled: true },
          },
          triggers: [
            triggers.queue({
              name: "mail-queue",
            }),
          ],
          env: {
            ENVIRONMENT: bindings.text("production"),
            VITE_ENVIRONMENT: bindings.text("production"),
            VITE_SITE_URL: bindings.text(
              "https://web.jorna-pharmacy.workers.dev"
            ),
            LOG_LEVEL: bindings.text("warn"),
            VITE_SUPPORT_MAIL: bindings.text(
              "milon.chandra.dey.92@gmail.com"
            ),
            VITE_SYSTEM_MAIL: bindings.text("milon.chandra.dey.92@gmail.com"),
            MAIL_USER: bindings.text("milon.chandra.dey.92@gmail.com"),
            MAIL_PASS: bindings.secret(),
            VITE_TURNSTILE_SITE_KEY: bindings.text("0x4AAAAAAHIRF8GHE69SLTM8"),
            BETTER_AUTH_SECRET: bindings.secret(),
            TURNSTILE_SECRET_KEY: bindings.secret(),
            SENTRY_DSN: bindings.secret(),
            TRUSTED_ORIGINS: bindings.text(
              "https://web.jorna-pharmacy.workers.dev"
            ),
            DOMAIN: bindings.text("jorna-pharmacy.workers.dev"),
            DB: bindings.d1({
              name: "jornapharmacy-db",
              id: "ab3d3c70-07b0-47e4-991e-2a9460e069a3",
              dev: {
                remote: false,
              },
            }),
            MAIL_QUEUE: bindings.queue({
              name: "mail-queue",
            }),
            RATE_LIMITER: bindings.rateLimit({
              namespace: "1001",
              simple: {
                limit: 60,
                period: 60,
              },
            }),
          },
        },
      };
    }
    case "staging": {
      return {
        worker: {
          name: "web-staging",
          compatibilityDate: "2026-11-17",
          compatibilityFlags: ["nodejs_compat"],
          entrypoint: "src/server.ts",
          assets: { htmlHandling: "drop-trailing-slash" },
          workersDev: true,
          observability: {
            enabled: true,
            logs: { enabled: true, headSamplingRate: 1 },
            traces: { enabled: true, headSamplingRate: 0.1 },
            issues: { enabled: true },
          },
          triggers: [
            triggers.queue({
              name: "mail-queue-staging",
            }),
          ],
          env: {
            ENVIRONMENT: bindings.text("staging"),
            VITE_ENVIRONMENT: bindings.text("staging"),
            VITE_SITE_URL: bindings.text(
              "https://web-staging.jorna-pharmacy.workers.dev"
            ),
            LOG_LEVEL: bindings.text("info"),
            VITE_SUPPORT_MAIL: bindings.text(
              "milon.chandra.dey.92@gmail.com"
            ),
            VITE_SYSTEM_MAIL: bindings.text("milon.chandra.dey.92@gmail.com"),
            MAIL_USER: bindings.text("milon.chandra.dey.92@gmail.com"),
            MAIL_PASS: bindings.secret(),
            VITE_TURNSTILE_SITE_KEY: bindings.text("0x4AAAAAAHIRF8GHE69SLTM8"),
            BETTER_AUTH_SECRET: bindings.secret(),
            TURNSTILE_SECRET_KEY: bindings.secret(),
            SENTRY_DSN: bindings.secret(),
            TRUSTED_ORIGINS: bindings.text(
              "https://web-staging.jorna-pharmacy.workers.dev"
            ),
            DOMAIN: bindings.text("jorna-pharmacy.workers.dev"),
            DB: bindings.d1({
              name: "jornapharmacy-db-stage",
              id: "01c002c3-f105-4444-9746-e4783c033335",
              dev: {
                remote: false,
              },
            }),
            MAIL_QUEUE: bindings.queue({
              name: "mail-queue-staging",
            }),
            RATE_LIMITER: bindings.rateLimit({
              namespace: "1002",
              simple: {
                limit: 60,
                period: 60,
              },
            }),
          },
        },
      };
    }
    default: {
      return {
        worker: {
          name: "web",
          compatibilityDate: "2026-11-17",
          compatibilityFlags: ["nodejs_compat"],
          entrypoint: "src/server.ts",
          assets: { htmlHandling: "drop-trailing-slash" },
          workersDev: true,
          observability: {
            enabled: true,
            logs: { enabled: true, headSamplingRate: 1 },
            traces: { enabled: true, headSamplingRate: 0.1 },
            issues: { enabled: true },
          },
          triggers: [
            triggers.queue({
              name: "mail-queue",
            }),
          ],
          env: {
            ENVIRONMENT: bindings.text("development"),
            VITE_ENVIRONMENT: bindings.text("development"),
            VITE_SITE_URL: bindings.text("http://localhost:3000"),
            LOG_LEVEL: bindings.text("info"),
            VITE_SUPPORT_MAIL: bindings.text(
              "milon.chandra.dey.92@gmail.com"
            ),
            VITE_SYSTEM_MAIL: bindings.text("milon.chandra.dey.92@gmail.com"),
            MAIL_USER: bindings.text("milon.chandra.dey.92@gmail.com"),
            MAIL_PASS: bindings.secret(),
            VITE_TURNSTILE_SITE_KEY: bindings.text("0x4AAAAAAHIRF8GHE69SLTM8"),
            BETTER_AUTH_SECRET: bindings.secret(),
            TURNSTILE_SECRET_KEY: bindings.secret(),
            SENTRY_DSN: bindings.secret(),
            TRUSTED_ORIGINS: bindings.text("http://localhost:3000"),
            DOMAIN: bindings.text("localhost"),
            DB: bindings.d1({
              name: "jornapharmacy-db-local",
              id: "00000000-0000-4000-8000-000000000000",
              dev: {
                remote: false,
              },
            }),
            MAIL_QUEUE: bindings.queue({
              name: "mail-queue",
            }),
            RATE_LIMITER: bindings.rateLimit({
              namespace: "1001",
              simple: {
                limit: 60,
                period: 60,
              },
            }),
          },
        },
      };
    }
  }
});
