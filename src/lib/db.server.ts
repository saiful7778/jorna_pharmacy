import { env as runtimeEnv } from "cloudflare:workers";

import { createDrizzleClient } from "#/db/clients/drizzle-client";
import type { DatabaseType } from "#/db/clients/drizzle-client";

import { getWorkerEnv } from "./worker-env";

let database: DatabaseType | undefined;
let databaseBinding: Env["DB"] | undefined;

export function getDb(): DatabaseType {
  const binding = getWorkerEnv()?.DB ?? runtimeEnv.DB;

  if (database && databaseBinding === binding) return database;

  databaseBinding = binding;
  database = createDrizzleClient(binding);
  return database;
}
