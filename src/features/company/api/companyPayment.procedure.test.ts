import { call } from "@orpc/server";
import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CompanyPaymentTable,
  CompanyTable,
  PurchaseTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import {
  companyPaymentStatsProcedure,
  createCompanyPaymentProcedure,
  listCompanyPaymentsProcedure,
} from "./companyPayment.procedure";

vi.mock("#/oRPC/middleware/auth.middleware", async () => {
  const { os } = await import("@orpc/server");
  const passThrough = os.middleware(({ next }) => next());

  return {
    authMiddleware: passThrough,
    userPermissionMiddleware: () => passThrough,
  };
});

const USER_ID = "11111111-1111-4111-8111-111111111111";
const COMPANY_ID = "55555555-5555-4555-8555-555555555555";
const PURCHASE_ONE_ID = "66666666-6666-4666-8666-666666666666";
const PURCHASE_TWO_ID = "67676767-6767-4676-8676-676767676767";

async function seed(db: MockDatabaseType) {
  await db.insert(UserTable).values({
    id: USER_ID,
    name: "John",
    email: "john@mail.com",
    role: "ADMIN",
  });
  await db.insert(CompanyTable).values({
    id: COMPANY_ID,
    name: "Square Pharma",
    phone: "01711111111",
  });
  await db.insert(PurchaseTable).values([
    {
      id: PURCHASE_ONE_ID,
      companyId: COMPANY_ID,
      companyInvoiceNo: "INV-1",
      subtotalAmount: 100,
      totalAmount: 100,
      paidAmount: 40,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    },
    {
      id: PURCHASE_TWO_ID,
      companyId: COMPANY_ID,
      companyInvoiceNo: "INV-2",
      subtotalAmount: 50,
      totalAmount: 50,
      paidAmount: 0,
      createdAt: new Date("2026-02-01T00:00:00.000Z"),
    },
  ]);
}

const buildContext = (db: MockDatabaseType) => ({
  context: {
    reqHeaders: new Headers(),
    db,
    user: { id: USER_ID },
    session: { id: "session-id" },
    roles: [{ roleName: "ADMIN" }],
    permissions: [
      { level: "system", resource: "company_payment", action: "manage" },
    ],
  } as unknown as ORPCContext,
});

describe("company payment procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seed(db);
  });

  it("lists payments with company and purchase details", async () => {
    await db.insert(CompanyPaymentTable).values({
      companyId: COMPANY_ID,
      purchaseId: PURCHASE_ONE_ID,
      amount: 40,
      note: "First payment",
      createdBy: USER_ID,
    });

    const result = await call(
      listCompanyPaymentsProcedure,
      { page: 1, limit: 20, searchFields: [] },
      buildContext(db)
    );

    expect(result.data.meta.totalCount).toBe(1);
    expect(result.data.data[0]).toMatchObject({
      companyId: COMPANY_ID,
      companyName: "Square Pharma",
      companyPhone: "01711111111",
      amount: 40,
      note: "First payment",
      purchaseId: PURCHASE_ONE_ID,
      purchase: {
        companyInvoiceNo: "INV-1",
        totalAmount: 100,
        paidAmount: 40,
        dueAmount: 60,
      },
    });
  });

  it("applies a payment to the oldest dues first and carries the rest forward", async () => {
    const result = await call(
      createCompanyPaymentProcedure,
      { companyId: COMPANY_ID, amount: 70, note: "Batch payment" },
      buildContext(db)
    );

    expect(result.data).toBeNull();

    const purchases = await db
      .select()
      .from(PurchaseTable)
      .orderBy(asc(PurchaseTable.createdAt));
    expect(purchases.map((purchase) => purchase.paidAmount)).toEqual([100, 10]);

    const payments = await db
      .select()
      .from(CompanyPaymentTable)
      .orderBy(asc(CompanyPaymentTable.amount));
    expect(payments.map((payment) => payment.amount)).toEqual([10, 60]);
    expect(payments.every((payment) => payment.note === "Batch payment")).toBe(
      true
    );
    expect(payments.every((payment) => payment.createdBy === USER_ID)).toBe(
      true
    );
  });

  it("rejects unknown companies, unknown purchases and overpayments", async () => {
    await expect(
      call(
        createCompanyPaymentProcedure,
        {
          companyId: "99999999-9999-4999-8999-999999999999",
          amount: 10,
        },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "COMPANY_NOT_FOUND" });

    await expect(
      call(
        createCompanyPaymentProcedure,
        {
          companyId: COMPANY_ID,
          purchaseId: "99999999-9999-4999-8999-999999999999",
          amount: 10,
        },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "PURCHASE_NOT_FOUND" });

    await expect(
      call(
        createCompanyPaymentProcedure,
        { companyId: COMPANY_ID, amount: 111 },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "PAYMENT_EXCEEDS" });
  });

  it("returns payment and purchase totals for the workspace", async () => {
    await db.insert(CompanyPaymentTable).values({
      companyId: COMPANY_ID,
      purchaseId: PURCHASE_ONE_ID,
      amount: 40,
    });

    const result = await call(
      companyPaymentStatsProcedure,
      {},
      buildContext(db)
    );

    expect(result.data).toMatchObject({
      totalPaid: 40,
      dueAmount: 110,
      purchaseCount: 2,
      paymentCount: 1,
      totalPurchases: 150,
    });
    expect(result.data.lastPurchaseAt).toEqual(
      new Date("2026-02-01T00:00:00.000Z")
    );
  });

  it("filters the list by company", async () => {
    const otherCompanyId = "77777777-7777-4777-8777-777777777777";
    await db.insert(CompanyTable).values({
      id: otherCompanyId,
      name: "Beximco",
    });
    await db.insert(CompanyPaymentTable).values([
      { companyId: COMPANY_ID, amount: 10 },
      { companyId: otherCompanyId, amount: 20 },
    ]);

    const result = await call(
      listCompanyPaymentsProcedure,
      {
        page: 1,
        limit: 20,
        searchFields: [],
        filter: { companyId: otherCompanyId },
      },
      buildContext(db)
    );

    expect(result.data.meta.totalCount).toBe(1);
    expect(result.data.data[0]?.companyId).toBe(otherCompanyId);
  });

  it("keeps payments tied to a single purchase when one is selected", async () => {
    await call(
      createCompanyPaymentProcedure,
      { companyId: COMPANY_ID, purchaseId: PURCHASE_TWO_ID, amount: 20 },
      buildContext(db)
    );

    const [first, second] = await db
      .select()
      .from(PurchaseTable)
      .where(eq(PurchaseTable.companyId, COMPANY_ID))
      .orderBy(asc(PurchaseTable.createdAt));

    expect(first?.paidAmount).toBe(40);
    expect(second?.paidAmount).toBe(20);
  });
});
