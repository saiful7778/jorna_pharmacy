import { env as runtimeEnv } from "cloudflare:workers";

import { createDrizzleClient } from "#/db/clients/drizzle-client";
import type { DatabaseType } from "#/db/clients/drizzle-client";

let database: DatabaseType | undefined;

export function getDb(): DatabaseType {
  if (database) return database;

  database = createDrizzleClient(runtimeEnv.DB);
  return database;
}
