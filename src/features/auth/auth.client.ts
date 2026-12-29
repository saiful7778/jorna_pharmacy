import { env } from "#/lib/env";

import { createAuthClient } from "./auth.client-config";

export const authClient = createAuthClient({
  baseURL: env.VITE_SITE_URL,
});
