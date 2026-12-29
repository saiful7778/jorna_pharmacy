import path from "node:path";

import { getPlatformProxy } from "wrangler";

import { createDrizzleClient } from "../clients/drizzle-client";

type SeedEnv = {
  DB: D1Database;
};

export async function seedDbClient() {
  const configPath = process.env.WRANGLER_CONFIG_PATH;
  const isRemote = process.env.SEED_REMOTE === "true";

  if (!configPath) {
    throw new Error(
      "WRANGLER_CONFIG_PATH must point to an app's wrangler.seed.jsonc file"
    );
  }

  console.log(
    `🔌 Connecting to the ${isRemote ? "remote" : "local"} D1 database via ${configPath}\n`
  );

  const { env, dispose } = await getPlatformProxy<SeedEnv>({
    configPath,
    environment: isRemote ? (process.env.SEED_ENV ?? "production") : undefined,
    remoteBindings: isRemote,
    // resolve from the app folder, not the folder you run the script in
    persist: isRemote
      ? false
      : { path: path.join(path.dirname(configPath), ".cloudflare/state/v3") },
  });

  const db = createDrizzleClient(env.DB);

  return { db, dispose };
}
