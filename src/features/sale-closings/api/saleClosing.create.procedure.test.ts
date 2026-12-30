import { call } from "@orpc/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CompanyPaymentTable,
  CompanyTable,
  ExpenseTable,
  SaleClosingTable,
  SaleInvoiceTable,
  SaleTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import { saleClosingCreateSchema } from "../saleClosing.schema";
import {
  listSaleClosingProcedure,
  saleClosingCreateProcedure,
  saleClosingDetailsProcedure,
  saleClosingPreviewProcedure,
  saleClosingStatsProcedure,
} from "./saleClosing.procedure";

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

async function seedSale(
  db: MockDatabaseType,
  {
    id,
    invoiceId,
    number,
    totalAmount,
    paidAmount,
    createdAt,
  }: {
    id: string;
    invoiceId: string;
    number: string;
    totalAmount: number;
    paidAmount: number;
    createdAt: Date;
  }
) {
  await db.insert(SaleInvoiceTable).values({
    id: invoiceId,
    number,
    isLinked: true,
  });
  await db.insert(SaleTable).values({
    id,
    invoiceId,
    subtotalAmount: totalAmount,
    totalAmount,
    paidAmount,
    createdAt,
  });
}

async function seedCompanyPayment(
  db: MockDatabaseType,
  { amount, createdAt }: { amount: number; createdAt: Date }
) {
  await db.insert(CompanyTable).values({
    id: COMPANY_ID,
    name: "Square Pharma",
  });
  await db.insert(CompanyPaymentTable).values({
    companyId: COMPANY_ID,
    amount,
    createdAt,
  });
}

function buildContext(db: MockDatabaseType) {
  return {
    context: {
      reqHeaders: new Headers(),
      db,
      user: { id: USER_ID, timezone: "Asia/Dhaka" },
      session: { id: "session-id" },
      permissions: [
        { level: "system", resource: "sale_closing", action: "create" },
      ],
      roles: [{ roleName: "ADMIN" }],
    } as unknown as ORPCContext,
  };
}

function createClosing(
  db: MockDatabaseType,
  input: {
    totalSales: number;
    totalSalary: number;
    totalExpenses?: number;
    countedCash?: number;
    note?: string;
  }
) {
  const { context } = buildContext(db);
  return call(saleClosingCreateProcedure, input, { context });
}

describe("sale closing create procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.insert(UserTable).values({
      id: USER_ID,
      name: "John",
      email: "john@mail.com",
      role: "ADMIN",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("stores totals, uses totalSales as cash received, and records the user", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));

    const result = await createClosing(db, {
      totalSales: 12500,
      totalSalary: 3000,
    });

    expect(result.data).toMatchObject({
      totalSales: 12500,
      cashReceived: 12500,
      totalSalary: 3000,
      closedBy: USER_ID,
      periodStart: new Date("2026-10-28T18:00:00.000Z"),
      periodEnd: new Date("2026-10-29T10:00:00.000Z"),
    });

    // Salary is an outflow on its own, so it must be subtracted exactly once
    const { data: fetchedClosing } = await call(
      saleClosingDetailsProcedure,
      { saleClosingId: result.data.id },
      buildContext(db)
    );

    expect(fetchedClosing.expectedCash).toBe(9500);
  });

  it("rejects a second closing on the same day", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));
    await createClosing(db, { totalSales: 100, totalSalary: 10 });

    vi.setSystemTime(new Date("2026-10-29T14:00:00.000Z"));
    await expect(
      createClosing(db, { totalSales: 200, totalSalary: 20 })
    ).rejects.toMatchObject({ code: "ALREADY_CLOSED_TODAY" });

    const rows = await db.select().from(SaleClosingTable);
    expect(rows).toHaveLength(1);
  });

  it("starts the next closing where the previous closing ended", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));
    await createClosing(db, { totalSales: 100, totalSalary: 10 });

    vi.setSystemTime(new Date("2026-10-30T09:00:00.000Z"));
    const result = await createClosing(db, {
      totalSales: 300,
      totalSalary: 30,
    });

    expect(result.data.periodStart).toEqual(
      new Date("2026-10-29T10:00:00.000Z")
    );
    expect(result.data.periodEnd).toEqual(new Date("2026-10-30T09:00:00.000Z"));
  });

  it("previews recorded sales and company payments since the last closing", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));

    await seedSale(db, {
      id: "77777777-7777-4777-8777-777777777777",
      invoiceId: "88888888-8888-4888-8888-888888888888",
      number: "0001",
      totalAmount: 500,
      paidAmount: 400,
      createdAt: new Date("2026-10-29T08:00:00.000Z"),
    });
    await seedCompanyPayment(db, {
      amount: 120,
      createdAt: new Date("2026-10-29T09:00:00.000Z"),
    });

    const { data } = await call(
      saleClosingPreviewProcedure,
      undefined,
      buildContext(db)
    );

    expect(data).toEqual({
      totalSales: 500,
      companyPaid: 120,
      totalExpenses: 0,
    });

    vi.setSystemTime(new Date("2026-10-30T09:00:00.000Z"));
    await createClosing(db, { totalSales: 500, totalSalary: 50 });

    vi.setSystemTime(new Date("2026-10-30T11:00:00.000Z"));
    await seedSale(db, {
      id: "99999999-9999-4999-8999-999999999999",
      invoiceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      number: "0003",
      totalAmount: 70,
      paidAmount: 70,
      createdAt: new Date("2026-10-30T10:00:00.000Z"),
    });

    const { data: nextPreview } = await call(
      saleClosingPreviewProcedure,
      undefined,
      buildContext(db)
    );

    expect(nextPreview).toEqual({
      totalSales: 70,
      companyPaid: 0,
      totalExpenses: 0,
    });
  });

  it("previews recorded expenses and rejects expenses below them", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));

    await db.insert(ExpenseTable).values([
      {
        category: "electricity",
        amount: 250,
        createdAt: new Date("2026-10-29T09:00:00.000Z"),
      },
      {
        category: "snacks",
        amount: 50,
        createdAt: new Date("2026-10-29T09:30:00.000Z"),
      },
      {
        category: "packing",
        amount: 999,
        createdAt: new Date("2026-10-29T08:00:00.000Z"),
        deletedAt: new Date("2026-10-29T08:30:00.000Z"),
      },
    ]);

    const { data } = await call(
      saleClosingPreviewProcedure,
      undefined,
      buildContext(db)
    );

    expect(data).toEqual({
      totalSales: 0,
      companyPaid: 0,
      totalExpenses: 300,
    });

    await expect(
      createClosing(db, {
        totalSales: 100,
        totalSalary: 0,
        totalExpenses: 200,
      })
    ).rejects.toMatchObject({ code: "LESS_THAN_RECORDED_EXPENSES" });

    const result = await createClosing(db, {
      totalSales: 100,
      totalSalary: 0,
      totalExpenses: 350,
    });

    expect(result.data).toMatchObject({ totalExpenses: 350 });
  });

  it("creates a walk-in sale for the extra sales amount and stores totals", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));

    await seedSale(db, {
      id: "77777777-7777-4777-8777-777777777777",
      invoiceId: "88888888-8888-4888-8888-888888888888",
      number: "0001",
      totalAmount: 500,
      paidAmount: 400,
      createdAt: new Date("2026-10-29T08:00:00.000Z"),
    });
    await seedCompanyPayment(db, {
      amount: 120,
      createdAt: new Date("2026-10-29T09:00:00.000Z"),
    });

    const result = await createClosing(db, {
      totalSales: 650,
      totalSalary: 100,
    });

    expect(result.data).toMatchObject({
      totalSales: 650,
      cashReceived: 550,
      companyPaid: 120,
      totalSalary: 100,
      totalRemaining: 430,
    });

    const sales = await db.select().from(SaleTable);
    expect(sales).toHaveLength(2);

    const walkInSale = sales.find(
      (sale) => sale.id !== "77777777-7777-4777-8777-777777777777"
    );
    expect(walkInSale).toMatchObject({
      customerId: null,
      totalAmount: 150,
      paidAmount: 150,
    });
  });

  it("rejects a second closing on the same Dhaka day even across UTC midnight", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T20:00:00.000Z"));
    await createClosing(db, { totalSales: 100, totalSalary: 10 });

    vi.setSystemTime(new Date("2026-10-30T10:00:00.000Z"));
    await expect(
      createClosing(db, { totalSales: 200, totalSalary: 20 })
    ).rejects.toMatchObject({ code: "ALREADY_CLOSED_TODAY" });
  });

  it("stores expenses, counted cash and note", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));

    const result = await createClosing(db, {
      totalSales: 1000,
      totalSalary: 100,
      totalExpenses: 50,
      countedCash: 880,
      note: "Evening count",
    });

    expect(result.data).toMatchObject({
      totalSales: 1000,
      totalSalary: 100,
      totalExpenses: 50,
      countedCash: 880,
      note: "Evening count",
    });

    const { data: details } = await call(
      saleClosingDetailsProcedure,
      { saleClosingId: result.data.id },
      buildContext(db)
    );
    expect(details.expectedCash).toBe(850);
  });

  it("carries the previous closing's cash into the next opening cash", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));
    await createClosing(db, {
      totalSales: 1000,
      totalSalary: 100,
      totalExpenses: 50,
      countedCash: 900,
    });

    vi.setSystemTime(new Date("2026-10-30T10:00:00.000Z"));
    const result = await createClosing(db, {
      totalSales: 200,
      totalSalary: 0,
    });

    expect(result.data).toMatchObject({
      openingCash: 900,
      cashReceived: 200,
    });
  });

  it("rejects total sales below the recorded sales", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));

    await seedSale(db, {
      id: "77777777-7777-4777-8777-777777777777",
      invoiceId: "88888888-8888-4888-8888-888888888888",
      number: "0001",
      totalAmount: 500,
      paidAmount: 500,
      createdAt: new Date("2026-10-29T08:00:00.000Z"),
    });

    await expect(
      createClosing(db, { totalSales: 400, totalSalary: 50 })
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const closings = await db.select().from(SaleClosingTable);
    expect(closings).toHaveLength(0);
  });
});

describe("sale closing list and stats procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await db.insert(UserTable).values({
      id: USER_ID,
      name: "John",
      email: "john@mail.com",
      role: "ADMIN",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("lists closings with expected cash and filters by period end", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));
    await createClosing(db, {
      totalSales: 1000,
      totalSalary: 100,
      totalExpenses: 50,
      countedCash: 880,
    });
    vi.setSystemTime(new Date("2026-10-30T10:00:00.000Z"));
    await createClosing(db, { totalSales: 500, totalSalary: 0 });

    const result = await call(
      listSaleClosingProcedure,
      {
        page: 1,
        limit: 20,
        filter: {
          periodEnd: {
            from: new Date("2026-10-29T00:00:00.000Z"),
            to: new Date("2026-10-31T00:00:00.000Z"),
          },
        },
      },
      buildContext(db)
    );

    expect(result.data.meta.totalCount).toBe(2);
    expect(result.data.data[0]).toMatchObject({
      totalSales: 500,
      expectedCash: 1380,
      closedByUser: { id: USER_ID, name: "John" },
    });
    expect(result.data.data[1]).toMatchObject({
      totalSales: 1000,
      expectedCash: 850,
    });

    const filtered = await call(
      listSaleClosingProcedure,
      {
        page: 1,
        limit: 20,
        filter: {
          periodEnd: {
            from: new Date("2026-10-30T00:00:00.000Z"),
            to: new Date("2026-10-31T00:00:00.000Z"),
          },
        },
      },
      buildContext(db)
    );
    expect(filtered.data.meta.totalCount).toBe(1);
    expect(filtered.data.data[0]?.totalSales).toBe(500);
  });

  it("returns closing totals, uncounted closings, and net variance", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-29T10:00:00.000Z"));
    await createClosing(db, {
      totalSales: 1000,
      totalSalary: 100,
      totalExpenses: 50,
      countedCash: 880,
    });
    vi.setSystemTime(new Date("2026-10-30T10:00:00.000Z"));
    await createClosing(db, { totalSales: 500, totalSalary: 0 });

    const result = await call(saleClosingStatsProcedure, {}, buildContext(db));

    expect(result.data).toEqual({
      closingCount: 2,
      uncountedCount: 1,
      totalSales: 1500,
      cashReceived: 1500,
      netVariance: 30,
    });
  });
});

describe("sale closing create schema", () => {
  it("accepts non-negative amounts entered as strings", () => {
    expect(
      saleClosingCreateSchema.parse({ totalSales: "1500.5", totalSalary: "0" })
    ).toEqual({ totalSales: 1500.5, totalSalary: 0 });
  });

  it("rejects empty and negative amounts", () => {
    expect(
      saleClosingCreateSchema.safeParse({ totalSales: "", totalSalary: 10 })
        .success
    ).toBe(false);
    expect(
      saleClosingCreateSchema.safeParse({ totalSales: 10, totalSalary: -1 })
        .success
    ).toBe(false);
  });

  it("parses optional expenses, counted cash and note", () => {
    expect(
      saleClosingCreateSchema.parse({
        totalSales: "1500",
        totalSalary: "100",
        totalExpenses: "50",
        countedCash: "1300",
        note: "Counted",
      })
    ).toEqual({
      totalSales: 1500,
      totalSalary: 100,
      totalExpenses: 50,
      countedCash: 1300,
      note: "Counted",
    });
  });

  it("treats an empty counted cash as not counted", () => {
    const parsed = saleClosingCreateSchema.parse({
      totalSales: "1500",
      totalSalary: "0",
      countedCash: "",
    });

    expect(parsed.countedCash).toBeUndefined();
  });

  it("rejects salary greater than total sales", () => {
    const result = saleClosingCreateSchema.safeParse({
      totalSales: 100,
      totalSalary: 150,
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.path).toEqual(["totalSalary"]);
      expect(result.error.issues[0]?.message).toBe(
        "Total salary cannot exceed total sales"
      );
    }
  });
});
