import { beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import { CustomerTable } from "#/db/schemas";

import { resolveCustomer } from "./customerResolver";

describe("resolveCustomer", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
  });

  it("does not attach a new customer to a name that only contains the input", async () => {
    await db.insert(CustomerTable).values({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Karim Rahim",
    });

    const result = await resolveCustomer(db, {
      id: undefined,
      name: "Rahim",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.id).not.toBe("11111111-1111-4111-8111-111111111111");
    }
    expect(await db.select().from(CustomerTable)).toHaveLength(2);
  });

  it("requires the phone number to match exactly when supplied", async () => {
    await db.insert(CustomerTable).values({
      name: "Rahim",
      phone: "01711111111",
    });

    const result = await resolveCustomer(db, {
      id: undefined,
      name: "Rahim",
      phone: "0171",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.id).not.toBe(
        (await db.select().from(CustomerTable))[0]?.id
      );
    }
    expect(await db.select().from(CustomerTable)).toHaveLength(2);
  });
});
