import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

import {
  ENVIRONMENT_SCHEMA,
  LOG_LEVEL_SCHEMA,
  stringArraySchema,
} from "./zod-schemas/baseZodSchema";

export const env = createEnv({
  skipValidation: process.env.SKIP_ENV_VALIDATION === "true",
  server: {
    ENVIRONMENT: ENVIRONMENT_SCHEMA.default("development"),
    LOG_LEVEL: LOG_LEVEL_SCHEMA,
    MAIL_USER: z.email(),
    MAIL_PASS: z.string(),
    BETTER_AUTH_SECRET: z.string(),
    TURNSTILE_SECRET_KEY: z.string().trim(),
    TRUSTED_ORIGINS: stringArraySchema.pipe(z.array(z.url())),
    DOMAIN: z.string(),
  },
  clientPrefix: "VITE_",
  client: {
    VITE_ENVIRONMENT: ENVIRONMENT_SCHEMA.default("development"),
    VITE_SITE_URL: z.url(),
    VITE_SUPPORT_MAIL: z.email(),
    VITE_SYSTEM_MAIL: z.email(),
    VITE_TURNSTILE_SITE_KEY: z.string().trim().default(""),
    VITE_SENTRY_DSN: z.url().optional(),
  },
  runtimeEnv:
    typeof window === "undefined"
      ? { ...process.env, ...import.meta.env }
      : import.meta.env,
  emptyStringAsUndefined: true,
});
