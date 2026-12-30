import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CompanyTable,
  PurchaseTable,
  SaleInvoiceTable,
  SaleTable,
} from "#/db/schemas";

const COMPANY_ID = "55555555-5555-4555-8555-555555555555";
const PURCHASE_ID = "66666666-6666-4666-8666-666666666666";
const SALE_ID = "77777777-7777-4777-8777-777777777777";
const INVOICE_ID = "88888888-8888-4888-8888-888888888888";

describe("paid amount guards", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.insert(CompanyTable).values({ id: COMPANY_ID, name: "Square" });
    await db.insert(PurchaseTable).values({
      id: PURCHASE_ID,
      companyId: COMPANY_ID,
      subtotalAmount: 100,
      totalAmount: 100,
      paidAmount: 50,
    });
    await db.insert(SaleInvoiceTable).values({
      id: INVOICE_ID,
      number: "0001",
      isLinked: true,
    });
    await db.insert(SaleTable).values({
      id: SALE_ID,
      invoiceId: INVOICE_ID,
      subtotalAmount: 100,
      totalAmount: 100,
      paidAmount: 50,
    });
  });

  it("blocks paying more than a sale total", async () => {
    await expect(
      db
        .update(SaleTable)
        .set({ paidAmount: 101 })
        .where(eq(SaleTable.id, SALE_ID))
    ).rejects.toThrow();
  });

  it("blocks paying more than a purchase total", async () => {
    await expect(
      db
        .update(PurchaseTable)
        .set({ paidAmount: 101 })
        .where(eq(PurchaseTable.id, PURCHASE_ID))
    ).rejects.toThrow();
  });
});
