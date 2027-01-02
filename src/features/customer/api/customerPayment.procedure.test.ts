import { call } from "@orpc/server";
import { asc } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CustomerPaymentTable,
  CustomerTable,
  SaleInvoiceTable,
  SaleTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/oRPC/orpc.types";

import {
  createCustomerPaymentProcedure,
  customerPaymentStatsProcedure,
  listCustomerPaymentsProcedure,
} from "./customerPayment.procedure";

vi.mock("#/oRPC/middleware/auth.middleware", async () => {
  const { os } = await import("@orpc/server");
  const passThrough = os.middleware(({ next }) => next());

  return {
    authMiddleware: passThrough,
    userPermissionMiddleware: () => passThrough,
  };
});

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CUSTOMER_ID = "33333333-3333-4333-8333-333333333333";
const INVOICE_ONE_ID = "99999999-9999-4999-8999-999999999999";
const INVOICE_TWO_ID = "98989898-9898-4898-8898-989898989898";
const SALE_ONE_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SALE_TWO_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

async function seed(db: MockDatabaseType) {
  await db.insert(UserTable).values({
    id: USER_ID,
    name: "John",
    email: "john@mail.com",
    role: "ADMIN",
  });
  await db.insert(CustomerTable).values({
    id: CUSTOMER_ID,
    name: "Rahim Uddin",
    phone: "01711111111",
  });
  await db.insert(SaleInvoiceTable).values([
    { id: INVOICE_ONE_ID, number: "0001", isLinked: true },
    { id: INVOICE_TWO_ID, number: "0002", isLinked: true },
  ]);
  await db.insert(SaleTable).values([
    {
      id: SALE_ONE_ID,
      customerId: CUSTOMER_ID,
      invoiceId: INVOICE_ONE_ID,
      subtotalAmount: 100,
      totalAmount: 100,
      paidAmount: 40,
      createdAt: new Date("2026-01-10T10:00:00.000Z"),
    },
    {
      id: SALE_TWO_ID,
      customerId: CUSTOMER_ID,
      invoiceId: INVOICE_TWO_ID,
      subtotalAmount: 50,
      totalAmount: 50,
      paidAmount: 10,
      createdAt: new Date("2026-02-10T10:00:00.000Z"),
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
      { level: "system", resource: "customer_payment", action: "manage" },
    ],
  } as unknown as ORPCContext,
});

describe("customer payment procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seed(db);
  });

  it("lists payments with customer and invoice details", async () => {
    await db.insert(CustomerPaymentTable).values({
      customerId: CUSTOMER_ID,
      saleId: SALE_ONE_ID,
      amount: 40,
      note: "First payment",
      createdBy: USER_ID,
    });

    const result = await call(
      listCustomerPaymentsProcedure,
      { page: 1, limit: 20, searchFields: [] },
      buildContext(db)
    );

    expect(result.data.meta.totalCount).toBe(1);
    expect(result.data.data[0]).toMatchObject({
      customerId: CUSTOMER_ID,
      customerName: "Rahim Uddin",
      customerPhone: "01711111111",
      saleId: SALE_ONE_ID,
      invoiceNo: "0001",
      saleTotalAmount: 100,
      amount: 40,
      note: "First payment",
    });
    expect(result.data.data[0]?.saleCreatedAt).toEqual(
      new Date("2026-01-10T10:00:00.000Z")
    );
  });

  it("applies a payment to the oldest dues first and carries the rest forward", async () => {
    const result = await call(
      createCustomerPaymentProcedure,
      { customerId: CUSTOMER_ID, amount: 70, note: "Batch payment" },
      buildContext(db)
    );

    expect(result.data).toBeNull();
    const sales = await db
      .select()
      .from(SaleTable)
      .orderBy(asc(SaleTable.createdAt));
    expect(sales.map((sale) => sale.paidAmount)).toEqual([100, 20]);

    const payments = await db
      .select()
      .from(CustomerPaymentTable)
      .orderBy(asc(CustomerPaymentTable.amount));
    expect(payments.map((payment) => payment.amount)).toEqual([10, 60]);
    expect(payments.every((payment) => payment.note === "Batch payment")).toBe(
      true
    );
    expect(payments.every((payment) => payment.createdBy === USER_ID)).toBe(
      true
    );
  });

  it("pays only the selected sale when a sale id is supplied", async () => {
    await call(
      createCustomerPaymentProcedure,
      {
        customerId: CUSTOMER_ID,
        saleId: SALE_TWO_ID,
        amount: 20,
      },
      buildContext(db)
    );

    const sales = await db
      .select()
      .from(SaleTable)
      .orderBy(asc(SaleTable.createdAt));
    expect(sales.map((sale) => sale.paidAmount)).toEqual([40, 30]);
    const payments = await db.select().from(CustomerPaymentTable);
    expect(payments).toHaveLength(1);
    expect(payments[0]).toMatchObject({
      saleId: SALE_TWO_ID,
      amount: 20,
    });
  });

  it("rejects unknown customers, unknown sales and overpayments", async () => {
    await expect(
      call(
        createCustomerPaymentProcedure,
        {
          customerId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
          amount: 10,
        },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "CUSTOMER_NOT_FOUND" });

    await expect(
      call(
        createCustomerPaymentProcedure,
        {
          customerId: CUSTOMER_ID,
          saleId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee",
          amount: 10,
        },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "SALE_NOT_FOUND" });

    await expect(
      call(
        createCustomerPaymentProcedure,
        { customerId: CUSTOMER_ID, amount: 101 },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "PAYMENT_EXCEEDS" });
  });

  it("returns payment and sale totals for the customer", async () => {
    await db.insert(CustomerPaymentTable).values([
      { customerId: CUSTOMER_ID, saleId: SALE_ONE_ID, amount: 40 },
      { customerId: CUSTOMER_ID, saleId: SALE_TWO_ID, amount: 10 },
    ]);

    const result = await call(
      customerPaymentStatsProcedure,
      { filter: { customerId: CUSTOMER_ID } },
      buildContext(db)
    );

    expect(result.data).toMatchObject({
      totalPaid: 50,
      dueAmount: 100,
      saleCount: 2,
      paymentCount: 2,
      totalSales: 150,
    });
    expect(result.data.lastPurchaseAt).toEqual(
      new Date("2026-02-10T10:00:00.000Z")
    );
  });

  it("includes general payments in stats", async () => {
    await db.insert(CustomerPaymentTable).values([
      { customerId: CUSTOMER_ID, saleId: SALE_ONE_ID, amount: 40 },
      { customerId: CUSTOMER_ID, amount: 15 },
    ]);

    const result = await call(
      customerPaymentStatsProcedure,
      { filter: { customerId: CUSTOMER_ID } },
      buildContext(db)
    );

    expect(result.data).toMatchObject({
      totalPaid: 55,
      dueAmount: 95,
      saleCount: 2,
      paymentCount: 2,
      totalSales: 150,
    });
  });
});
