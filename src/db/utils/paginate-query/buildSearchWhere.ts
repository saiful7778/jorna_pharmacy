import { or, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";

import { escapeLike } from "../escapeLike";

/**
 * Build a `where` condition for full-text search across columns.
 *
 * Uses `LIKE` (which SQLite evaluates case-insensitively for ASCII by default)
 * rather than the non-standard `ILIKE`, which D1 does not implement. The
 * explicit `ESCAPE '\'` clause is what makes {@link escapeLike} meaningful.
 */
export function buildSearchWhere(
  search: string | null | undefined,
  fields: Array<SQLiteColumn>
): SQL | undefined {
  if (!search || !fields.length) return undefined;

  const pattern = `%${escapeLike(search)}%`;
  const conditions = fields.map(
    (col) => sql`${col} like ${pattern} escape '\\'`
  );

  if (conditions.length === 0) return undefined;

  return conditions.length === 1 ? conditions[0] : or(...conditions);
}
