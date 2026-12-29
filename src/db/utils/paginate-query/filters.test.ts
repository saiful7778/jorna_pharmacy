import { createClient } from "@libsql/client";
import type { InValue } from "@libsql/client";
import type { SQL } from "drizzle-orm";
import {
  integer,
  SQLiteSyncDialect,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { beforeAll, describe, expect, test } from "vitest";

import { buildFilterWhere } from "./buildFilterWhere";
import { buildSearchWhere } from "./buildSearchWhere";

const ItemTable = sqliteTable("items", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  banned: integer("banned", { mode: "boolean" }).notNull(),
  count: integer("count").notNull(),
});

const dialect = new SQLiteSyncDialect();
const client = createClient({ url: ":memory:" });

async function selectIds(where: SQL | undefined) {
  if (!where) throw new Error("expected a where clause");

  const query = dialect.sqlToQuery(where);
  const result = await client.execute({
    sql: `select id from items where ${query.sql}`,
    args: query.params as Array<InValue>,
  });

  return result.rows.map((row) => row.id);
}

beforeAll(async () => {
  await client.execute(
    "create table items (id integer primary key, name text not null, banned integer not null, count integer not null)"
  );
  await client.execute(
    "insert into items (id, name, banned, count) values (1, '100% done', 0, 0), (2, '100 done', 1, 5)"
  );
});

describe("buildFilterWhere", () => {
  test("keeps false and 0 as real filters", async () => {
    expect(
      await selectIds(
        buildFilterWhere({ banned: false }, { banned: ItemTable.banned })
      )
    ).toEqual([1]);

    expect(
      await selectIds(
        buildFilterWhere({ count: 0 }, { count: ItemTable.count })
      )
    ).toEqual([1]);
  });
});

describe("buildSearchWhere", () => {
  test("treats LIKE wildcards in the search term literally", async () => {
    expect(await selectIds(buildSearchWhere("100%", [ItemTable.name]))).toEqual(
      [1]
    );
  });
});
