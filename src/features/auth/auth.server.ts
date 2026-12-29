import { tanstackStartCookies } from "better-auth/tanstack-start";

import { getDb } from "#/lib/db.server";
import { env } from "#/lib/env";
import { authLog } from "#/lib/logger.server";
import { getMail } from "#/lib/mail.server";
import { expectedTurnstileHostnames } from "#/lib/turnstile";

import { AUTH_TURNSTILE_ACTION } from "./auth.schema";
import { createAuth } from "./auth.server-config";
import type { AuthType } from "./auth.server-config";

let auth: AuthType | undefined;

export function getAuth(): AuthType {
  if (auth) return auth;

  const isDev = env.ENVIRONMENT === "development";
  const database = getDb();

  auth = createAuth({
    secret: env.BETTER_AUTH_SECRET,
    isDev,
    baseURL: env.VITE_SITE_URL,
    trustedOrigins: env.TRUSTED_ORIGINS,
    cookieDomain: env.DOMAIN,
    database,
    mailHooks: getMail(),
    logger: authLog,
    turnstile: {
      secretKey: env.TURNSTILE_SECRET_KEY,
      action: AUTH_TURNSTILE_ACTION,
      allowedHostnames: expectedTurnstileHostnames([env.VITE_SITE_URL], isDev),
    },
    plugins: [tanstackStartCookies()],
  });

  return auth;
}
