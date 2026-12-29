import { drizzle } from "drizzle-orm/d1";
import type { AnyD1Database, DrizzleD1Database } from "drizzle-orm/d1";

import * as schema from "../schemas";

export type DatabaseType = DrizzleD1Database<typeof schema>;

export function createDrizzleClient(db: AnyD1Database): DatabaseType {
  return drizzle(db, { schema });
}
