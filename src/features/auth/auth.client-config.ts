import { adminClient, inferAdditionalFields } from "better-auth/client/plugins";
import { createAuthClient as createBetterAuthClient } from "better-auth/react";

import { systemAc, systemRoles } from "./access-control";
import type { AuthType } from "./auth.server-config";

export interface AuthClientConfig {
  baseURL: string;
}

export function createAuthClient(config: AuthClientConfig) {
  return createBetterAuthClient({
    baseURL: config.baseURL,
    fetchOptions: {
      credentials: "include",
    },
    plugins: [
      inferAdditionalFields<AuthType>(),
      adminClient({ ac: systemAc, roles: systemRoles }),
    ],
  });
}
