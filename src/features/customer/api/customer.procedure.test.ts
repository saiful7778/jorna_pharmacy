import { call } from "@orpc/server";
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
import type { ORPCContext } from "#/types/orpc.types";

import {
  createCustomerProcedure,
  customerDetailsProcedure,
  listCustomerForSearchProcedure,
  listCustomerProcedure,
  updateCustomerProcedure,
} from "./customer.procedure";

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
const SECOND_ID = "44444444-4444-4444-8444-444444444444";
const INACTIVE_ID = "55555555-5555-4555-8555-555555555555";
const DELETED_ID = "66666666-6666-4666-8666-666666666666";
const INVOICE_ONE_ID = "99999999-9999-4999-8999-999999999999";
const INVOICE_TWO_ID = "98989898-9898-4898-8898-989898989898";
const SALE_ONE_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const SALE_TWO_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const PAYMENT_ONE_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const PAYMENT_TWO_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";

async function seed(db: MockDatabaseType) {
  await db.insert(UserTable).values({
    id: USER_ID,
    name: "John",
    email: "john@mail.com",
    role: "ADMIN",
  });
  await db.insert(CustomerTable).values([
    {
      id: CUSTOMER_ID,
      name: "Rahim Uddin",
      phone: "01711111111",
      address: "Dhaka",
    },
    { id: SECOND_ID, name: "Karim", phone: "01722222222" },
    { id: INACTIVE_ID, name: "Hidden", isActive: false },
    {
      id: DELETED_ID,
      name: "Deleted",
      deletedAt: new Date("2025-01-01T00:00:00.000Z"),
    },
  ]);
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
  await db.insert(CustomerPaymentTable).values([
    {
      id: PAYMENT_ONE_ID,
      customerId: CUSTOMER_ID,
      saleId: SALE_ONE_ID,
      amount: 40,
      note: "First payment",
      createdAt: new Date("2026-01-10T11:00:00.000Z"),
    },
    {
      id: PAYMENT_TWO_ID,
      customerId: CUSTOMER_ID,
      saleId: SALE_TWO_ID,
      amount: 10,
      note: "Second payment",
      createdAt: new Date("2026-02-15T11:00:00.000Z"),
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
    permissions: [{ level: "system", resource: "customer", action: "manage" }],
  } as unknown as ORPCContext,
});

describe("customer procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seed(db);
  });

  it("lists active customers with due and last purchase", async () => {
    const result = await call(
      listCustomerProcedure,
      { page: 1, limit: 20, searchFields: ["name", "phone"] },
      buildContext(db)
    );

    expect(result.data.meta.totalCount).toBe(3);
    expect(
      result.data.data.some((customer) => customer.id === DELETED_ID)
    ).toBe(false);
    const rahim = result.data.data.find(
      (customer) => customer.id === CUSTOMER_ID
    );
    expect(rahim).toMatchObject({
      name: "Rahim Uddin",
      dueAmount: 100,
    });
    expect(rahim?.lastPurchaseAt).toEqual(new Date("2026-02-10T10:00:00.000Z"));

    const searchResult = await call(
      listCustomerProcedure,
      {
        page: 1,
        limit: 20,
        search: "Karim",
        searchFields: ["name", "phone"],
      },
      buildContext(db)
    );
    expect(searchResult.data.meta.totalCount).toBe(1);
    expect(searchResult.data.data[0]?.id).toBe(SECOND_ID);
  });

  it("returns only active, non-deleted customers for search", async () => {
    const result = await call(
      listCustomerForSearchProcedure,
      { page: 1, limit: 20, searchFields: ["name"] },
      buildContext(db)
    );

    expect(result.data.map((customer) => customer.id)).toEqual([
      SECOND_ID,
      CUSTOMER_ID,
    ]);
  });

  it("creates and updates a customer", async () => {
    const created = await call(
      createCustomerProcedure,
      { name: "New Customer", phone: "01733333333", address: "Chattogram" },
      buildContext(db)
    );
    expect(created.data).toMatchObject({
      name: "New Customer",
      phone: "01733333333",
    });

    const updated = await call(
      updateCustomerProcedure,
      { customerId: CUSTOMER_ID, name: "Rahim Updated", isActive: false },
      buildContext(db)
    );
    expect(updated.data).toMatchObject({
      id: CUSTOMER_ID,
      name: "Rahim Updated",
      isActive: false,
    });

    await expect(
      call(
        updateCustomerProcedure,
        { customerId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee", name: "Ghost" },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("returns scoped and all-time customer details", async () => {
    const result = await call(
      customerDetailsProcedure,
      {
        customerId: CUSTOMER_ID,
        createdAt: {
          from: new Date("2026-02-01T00:00:00.000Z"),
          to: new Date("2026-02-28T23:59:59.999Z"),
        },
      },
      buildContext(db)
    );

    expect(result.data).toMatchObject({
      id: CUSTOMER_ID,
      name: "Rahim Uddin",
      summary: {
        totalSales: 50,
        totalPaid: 10,
        dueAmount: 40,
        saleCount: 1,
        paymentCount: 1,
        allTime: {
          totalSales: 150,
          totalPaid: 50,
          dueAmount: 100,
        },
      },
    });
    expect(result.data.summary.lastPurchaseAt).toEqual(
      new Date("2026-02-10T10:00:00.000Z")
    );
  });

  it("rejects customer details for an unknown customer", async () => {
    await expect(
      call(
        customerDetailsProcedure,
        { customerId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
