import { beforeEach, expect, it } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import { CompanyTable } from "#/db/schemas";

import { resolveCompany } from "./companyResolver";

let db: MockDatabaseType;

beforeEach(async () => {
  db = await createTestDatabase();
});

it("does not attach a new company to a name that only contains the input", async () => {
  await db.insert(CompanyTable).values({
    id: "11111111-1111-4111-8111-111111111111",
    name: "Square Pharma",
  });

  const result = await resolveCompany(db, {
    id: undefined,
    name: "Square",
  });

  expect(result.success).toBe(true);
  if (result.success) {
    expect(result.id).not.toBe("11111111-1111-4111-8111-111111111111");
  }
  expect(await db.select().from(CompanyTable)).toHaveLength(2);
});
