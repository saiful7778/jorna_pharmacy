import { call } from "@orpc/server";
import { asc, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CompanyTable,
  CustomerTable,
  MedicineTable,
  PurchaseItemTable,
  PurchaseTable,
  SaleInvoiceTable,
  SaleItemTable,
  SaleTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import {
  listSaleProcedure,
  saleCreateProcedure,
  saleDetailsProcedure,
  saleStatsProcedure,
  saleTrendProcedure,
} from "./sale.procedure";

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
const PURCHASE_ID = "66666666-6666-4666-8666-666666666666";
const MEDICINE_ID = "22222222-2222-4222-8222-222222222222";
const CUSTOMER_ID = "33333333-3333-4333-8333-333333333333";

async function seedBase(db: MockDatabaseType) {
  await db.insert(UserTable).values({
    id: USER_ID,
    name: "John",
    email: "john@mail.com",
    role: "ADMIN",
  });
  await db
    .insert(CompanyTable)
    .values({ id: COMPANY_ID, name: "Square Pharma" });
  await db.insert(PurchaseTable).values({
    id: PURCHASE_ID,
    companyId: COMPANY_ID,
    subtotalAmount: 0,
    totalAmount: 0,
  });
  await db.insert(CustomerTable).values({
    id: CUSTOMER_ID,
    name: "Rahim Uddin",
  });
  await db.insert(MedicineTable).values({
    id: MEDICINE_ID,
    name: "Napa",
    genericName: "Paracetamol",
    strength: "500mg",
    type: "tablet",
    baseUnit: "strip",
  });
}

type BatchSeed = {
  id: string;
  qtyRemaining: number;
  sellPerUnit: number;
  costPerUnit: number;
  expiryDate: Date | null;
  createdAt: Date;
};

async function seedBatches(db: MockDatabaseType, batches: Array<BatchSeed>) {
  await db.insert(PurchaseItemTable).values(
    batches.map((batch) => ({
      ...batch,
      purchaseId: PURCHASE_ID,
      medicineId: MEDICINE_ID,
      qtyPurchased: batch.qtyRemaining,
    }))
  );
}

function buildContext(db: MockDatabaseType) {
  return {
    context: {
      reqHeaders: new Headers(),
      db,
      user: { id: USER_ID },
      session: { id: "session-id" },
      permissions: [{ level: "system", resource: "sale", action: "create" }],
      roles: [{ roleName: "ADMIN" }],
    } as unknown as ORPCContext,
  };
}

function createSaleInput({
  quantity,
  totalAmount,
}: {
  quantity: number;
  totalAmount: number;
}) {
  return {
    customerId: CUSTOMER_ID,
    customerName: "Rahim Uddin",
    items: [{ medicineId: MEDICINE_ID, quantity }],
    totalAmount,
    discountAmount: 0,
    paidAmount: totalAmount,
  };
}

function createStatsContext(row?: {
  saleCount: number;
  totalRevenue: number;
  totalPaid: number;
  dueAmount: number;
}) {
  const where = vi.fn().mockResolvedValue(row ? [row] : []);
  const from = vi.fn().mockReturnValue({ where });
  const select = vi.fn().mockReturnValue({ from });

  const context = {
    reqHeaders: new Headers(),
    db: { select },
    user: { id: USER_ID },
    session: { id: "session-id" },
    permissions: [{ level: "system", resource: "sale", action: "list" }],
    roles: [{ roleName: "admin" }],
  } as unknown as ORPCContext;

  return { context };
}

describe("sale stats procedure", () => {
  it("returns the aggregated sale totals", async () => {
    const { context } = createStatsContext({
      saleCount: 3,
      totalRevenue: 12500,
      totalPaid: 10000,
      dueAmount: 2500,
    });

    const result = await call(
      saleStatsProcedure,
      {
        filter: {
          createdAt: {
            from: "2026-10-01T00:00:00.000Z",
            to: "2026-10-31T23:59:59.999Z",
          },
        },
      },
      { context }
    );

    expect(result.data).toEqual({
      saleCount: 3,
      totalRevenue: 12500,
      totalPaid: 10000,
      dueAmount: 2500,
    });
  });

  it("returns zeroed stats when no sales match", async () => {
    const { context } = createStatsContext();

    const result = await call(saleStatsProcedure, {}, { context });

    expect(result.data).toEqual({
      saleCount: 0,
      totalRevenue: 0,
      totalPaid: 0,
      dueAmount: 0,
    });
  });
});

describe("sale create procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("splits a sale line across the earliest-expiry batches and decrements their stock", async () => {
    await seedBatches(db, [
      {
        id: "batch-later",
        qtyRemaining: 10,
        sellPerUnit: 12,
        costPerUnit: 7,
        expiryDate: new Date("2027-06-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "batch-earlier",
        qtyRemaining: 2,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-02-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);
    const result = await call(
      saleCreateProcedure,
      createSaleInput({ quantity: 4, totalAmount: 44 }),
      { context }
    );

    expect(result.data).toMatchObject({ subtotalAmount: 44, totalAmount: 44 });

    const items = await db
      .select()
      .from(SaleItemTable)
      .where(eq(SaleItemTable.saleId, result.data.id))
      .orderBy(asc(SaleItemTable.unitPrice));

    expect(items).toMatchObject([
      {
        medicineId: MEDICINE_ID,
        purchaseItemId: "batch-earlier",
        qty: 2,
        unitPrice: 10,
        unitCost: 6,
        lineTotal: 20,
      },
      {
        medicineId: MEDICINE_ID,
        purchaseItemId: "batch-later",
        qty: 2,
        unitPrice: 12,
        unitCost: 7,
        lineTotal: 24,
      },
    ]);

    const batches = await db
      .select({
        id: PurchaseItemTable.id,
        qtyRemaining: PurchaseItemTable.qtyRemaining,
      })
      .from(PurchaseItemTable)
      .orderBy(asc(PurchaseItemTable.id));

    expect(batches).toEqual([
      { id: "batch-earlier", qtyRemaining: 0 },
      { id: "batch-later", qtyRemaining: 8 },
    ]);
  });

  it("ignores a provided subtotalAmount when items are present", async () => {
    await seedBatches(db, [
      {
        id: "batch-subtotal",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);
    const result = await call(
      saleCreateProcedure,
      {
        ...createSaleInput({ quantity: 4, totalAmount: 40 }),
        subtotalAmount: 999,
      },
      { context }
    );

    expect(result.data).toMatchObject({ subtotalAmount: 40, totalAmount: 40 });
  });

  it("uses a provided subtotalAmount when there are no items", async () => {
    const { context } = buildContext(db);

    const result = await call(
      saleCreateProcedure,
      {
        items: [],
        subtotalAmount: 120,
        discountAmount: 10,
        totalAmount: 110,
        paidAmount: 0,
      },
      { context }
    );

    expect(result.data).toMatchObject({
      subtotalAmount: 120,
      discountAmount: 10,
      totalAmount: 110,
    });
  });

  it("marks a walk-in sale without a customer as fully paid", async () => {
    await seedBatches(db, [
      {
        id: "batch-walkin",
        qtyRemaining: 5,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);
    const result = await call(
      saleCreateProcedure,
      {
        items: [{ medicineId: MEDICINE_ID, quantity: 2 }],
        totalAmount: 20,
        discountAmount: 0,
        paidAmount: 0,
      },
      { context }
    );

    expect(result.data).toMatchObject({
      customerId: null,
      totalAmount: 20,
      paidAmount: 20,
    });
  });

  it("aggregates duplicate medicine lines before allocating batches", async () => {
    await seedBatches(db, [
      {
        id: "batch-1",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);
    const result = await call(
      saleCreateProcedure,
      {
        ...createSaleInput({ quantity: 1, totalAmount: 30 }),
        items: [
          { medicineId: MEDICINE_ID, quantity: 1 },
          { medicineId: MEDICINE_ID, quantity: 2 },
        ],
      },
      { context }
    );

    const items = await db
      .select()
      .from(SaleItemTable)
      .where(eq(SaleItemTable.saleId, result.data.id));

    expect(items).toMatchObject([
      { purchaseItemId: "batch-1", qty: 3, lineTotal: 30 },
    ]);
  });

  it("rejects the sale without writing when the aggregated quantity exceeds available stock", async () => {
    await seedBatches(db, [
      {
        id: "batch-1",
        qtyRemaining: 3,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);

    await expect(
      call(
        saleCreateProcedure,
        createSaleInput({ quantity: 4, totalAmount: 40 }),
        { context }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(await db.select().from(SaleTable)).toEqual([]);
    expect(await db.select().from(SaleItemTable)).toEqual([]);

    const [batch] = await db
      .select({ qtyRemaining: PurchaseItemTable.qtyRemaining })
      .from(PurchaseItemTable);
    expect(batch?.qtyRemaining).toBe(3);
  });

  it("rejects an unknown medicine", async () => {
    const { context } = buildContext(db);

    await expect(
      call(
        saleCreateProcedure,
        {
          ...createSaleInput({ quantity: 1, totalAmount: 10 }),
          items: [
            {
              medicineId: "77777777-7777-4777-8777-777777777777",
              quantity: 1,
            },
          ],
        },
        { context }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    expect(await db.select().from(SaleTable)).toEqual([]);
  });

  it("links the invoice to the sale so a later sale gets a new invoice number", async () => {
    await seedBatches(db, [
      {
        id: "batch-1",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);
    const first = await call(
      saleCreateProcedure,
      createSaleInput({ quantity: 1, totalAmount: 10 }),
      { context }
    );

    const [firstInvoice] = await db
      .select()
      .from(SaleInvoiceTable)
      .where(eq(SaleInvoiceTable.id, first.data.invoiceId));

    expect(firstInvoice).toMatchObject({
      isLinked: true,
      reservedBy: null,
      reservedUntil: null,
    });

    const second = await call(
      saleCreateProcedure,
      createSaleInput({ quantity: 1, totalAmount: 10 }),
      { context }
    );

    expect(second.data.invoiceId).not.toBe(first.data.invoiceId);
    expect(await db.select().from(SaleTable)).toHaveLength(2);
  });

  it("never reuses an invoice that already belongs to a sale, even if it looks unreserved", async () => {
    await seedBatches(db, [
      {
        id: "batch-1",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);
    const first = await call(
      saleCreateProcedure,
      createSaleInput({ quantity: 1, totalAmount: 10 }),
      { context }
    );

    // Reproduces rows written by the old code, which left the invoice unlinked
    // with a lapsed reservation while a sale already pointed at it.
    await db
      .update(SaleInvoiceTable)
      .set({ isLinked: false, reservedUntil: new Date(Date.now() - 60_000) })
      .where(eq(SaleInvoiceTable.id, first.data.invoiceId));

    const second = await call(
      saleCreateProcedure,
      createSaleInput({ quantity: 1, totalAmount: 10 }),
      { context }
    );

    expect(second.data.invoiceId).not.toBe(first.data.invoiceId);
    expect(await db.select().from(SaleTable)).toHaveLength(2);
  });

  it("releases the reserved invoice when the sale write fails", async () => {
    await seedBatches(db, [
      {
        id: "batch-1",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    // Reuse the first sale id so the second insert hits the primary key
    const { context } = buildContext(db);
    await call(
      saleCreateProcedure,
      createSaleInput({ quantity: 1, totalAmount: 10 }),
      { context }
    );

    const [existingSale] = await db.select().from(SaleTable);
    vi.spyOn(crypto, "randomUUID").mockReturnValueOnce(
      existingSale!.id as `${string}-${string}-${string}-${string}-${string}`
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(
      call(
        saleCreateProcedure,
        createSaleInput({ quantity: 1, totalAmount: 10 }),
        { context }
      )
    ).rejects.toBeTruthy();

    const invoices = await db.select().from(SaleInvoiceTable);
    const reusable = invoices.filter((invoice) => !invoice.isLinked);

    expect(reusable).toHaveLength(1);
    expect(reusable[0]).toMatchObject({
      reservedBy: null,
      reservedUntil: null,
    });
    expect(await db.select().from(SaleTable)).toHaveLength(1);

    vi.restoreAllMocks();
  });
  it("rejects a customer payment above the computed sale total", async () => {
    await seedBatches(db, [
      {
        id: "batch-price",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);

    await expect(
      call(
        saleCreateProcedure,
        createSaleInput({ quantity: 1, totalAmount: 100 }),
        { context }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(await db.select().from(SaleTable)).toHaveLength(0);
    expect(await db.select().from(SaleInvoiceTable)).toHaveLength(0);
  });

  it("rejects an unknown customer instead of creating a walk-in sale", async () => {
    await seedBatches(db, [
      {
        id: "batch-customer",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-01-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);

    await expect(
      call(
        saleCreateProcedure,
        {
          ...createSaleInput({ quantity: 1, totalAmount: 10 }),
          customerId: "99999999-9999-4999-8999-999999999999",
        },
        { context }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    expect(await db.select().from(SaleTable)).toHaveLength(0);
  });

  it("does not sell expired batches", async () => {
    await seedBatches(db, [
      {
        id: "batch-expired",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2020-01-01T00:00:00.000Z"),
        createdAt: new Date("2019-01-01T00:00:00.000Z"),
      },
    ]);

    const { context } = buildContext(db);

    await expect(
      call(
        saleCreateProcedure,
        createSaleInput({ quantity: 1, totalAmount: 10 }),
        { context }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});

describe("sale list, trend and details procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("lists active sales with customer, item count, due, filters, and search", async () => {
    await seedBatches(db, [
      {
        id: "batch-list",
        qtyRemaining: 10,
        sellPerUnit: 50,
        costPerUnit: 6,
        expiryDate: new Date("2027-06-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);
    await db.insert(SaleInvoiceTable).values([
      {
        id: "11111111-1111-4111-8111-111111111111",
        number: "0001",
        isLinked: true,
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        number: "0002",
        isLinked: true,
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        number: "0003",
        isLinked: true,
      },
    ]);
    const saleOneId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
    const saleTwoId = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
    await db.insert(SaleTable).values([
      {
        id: saleOneId,
        customerId: CUSTOMER_ID,
        invoiceId: "11111111-1111-4111-8111-111111111111",
        subtotalAmount: 100,
        totalAmount: 100,
        paidAmount: 40,
        createdAt: new Date("2026-01-10T10:00:00.000Z"),
      },
      {
        id: saleTwoId,
        invoiceId: "22222222-2222-4222-8222-222222222222",
        subtotalAmount: 50,
        totalAmount: 50,
        paidAmount: 50,
        createdAt: new Date("2026-02-10T10:00:00.000Z"),
      },
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        invoiceId: "33333333-3333-4333-8333-333333333333",
        subtotalAmount: 999,
        totalAmount: 999,
        paidAmount: 999,
        deletedAt: new Date("2026-03-10T10:00:00.000Z"),
        createdAt: new Date("2026-03-10T10:00:00.000Z"),
      },
    ]);
    await db.insert(SaleItemTable).values({
      saleId: saleOneId,
      medicineId: MEDICINE_ID,
      purchaseItemId: "batch-list",
      qty: 2,
      unitPrice: 50,
      unitCost: 6,
      lineTotal: 100,
    });
    const { context } = buildContext(db);

    const listResult = await call(
      listSaleProcedure,
      {
        page: 1,
        limit: 20,
        searchFields: ["invoiceNo", "customerName", "customerPhone"],
      },
      { context }
    );
    expect(listResult.data.meta.totalCount).toBe(2);
    expect(listResult.data.data[0]).toMatchObject({
      id: saleTwoId,
      invoiceNo: "0002",
      itemCount: 0,
      dueAmount: 0,
      customer: null,
    });
    expect(listResult.data.data[1]).toMatchObject({
      id: saleOneId,
      invoiceNo: "0001",
      itemCount: 1,
      dueAmount: 60,
      customer: { id: CUSTOMER_ID, name: "Rahim Uddin" },
    });

    const unpaidResult = await call(
      listSaleProcedure,
      { page: 1, limit: 20, searchFields: ["invoiceNo"], unpaidOnly: true },
      { context }
    );
    expect(unpaidResult.data.data.map((sale) => sale.id)).toEqual([saleOneId]);

    const searchResult = await call(
      listSaleProcedure,
      { page: 1, limit: 20, search: "0002", searchFields: ["invoiceNo"] },
      { context }
    );
    expect(searchResult.data.meta.totalCount).toBe(1);
    expect(searchResult.data.data[0]?.id).toBe(saleTwoId);
  });

  it("groups sales by local day in the trend data", async () => {
    await db.insert(SaleInvoiceTable).values([
      {
        id: "11111111-1111-4111-8111-111111111111",
        number: "0001",
        isLinked: true,
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        number: "0002",
        isLinked: true,
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        number: "0003",
        isLinked: true,
      },
    ]);
    await db.insert(SaleTable).values([
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        invoiceId: "11111111-1111-4111-8111-111111111111",
        subtotalAmount: 100,
        totalAmount: 100,
        paidAmount: 40,
        createdAt: new Date("2026-10-01T23:30:00.000Z"),
      },
      {
        id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
        invoiceId: "22222222-2222-4222-8222-222222222222",
        subtotalAmount: 50,
        totalAmount: 50,
        paidAmount: 50,
        createdAt: new Date("2026-10-02T01:00:00.000Z"),
      },
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        invoiceId: "33333333-3333-4333-8333-333333333333",
        subtotalAmount: 20,
        totalAmount: 20,
        paidAmount: 20,
        createdAt: new Date("2026-10-03T01:00:00.000Z"),
      },
    ]);

    const result = await call(
      saleTrendProcedure,
      { utcOffsetMinutes: 360 },
      buildContext(db)
    );

    expect(result.data).toEqual([
      { date: "2026-10-02", saleCount: 2, revenue: 150, collected: 90 },
      { date: "2026-10-03", saleCount: 1, revenue: 20, collected: 20 },
    ]);
  });

  it("returns sale details with customer and medicine items", async () => {
    await seedBatches(db, [
      {
        id: "batch-details",
        qtyRemaining: 10,
        sellPerUnit: 10,
        costPerUnit: 6,
        expiryDate: new Date("2027-06-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);
    const { context } = buildContext(db);
    const created = await call(
      saleCreateProcedure,
      {
        ...createSaleInput({ quantity: 2, totalAmount: 20 }),
        paidAmount: 5,
      },
      { context }
    );

    const result = await call(
      saleDetailsProcedure,
      { saleId: created.data.id },
      { context }
    );

    expect(result.data).toMatchObject({
      id: created.data.id,
      subtotalAmount: 20,
      totalAmount: 20,
      paidAmount: 5,
      dueAmount: 15,
      customer: {
        id: CUSTOMER_ID,
        name: "Rahim Uddin",
      },
    });
    expect(result.data.invoiceNo).toBeTruthy();
    expect(result.data.items).toHaveLength(1);
    expect(result.data.items[0]).toMatchObject({
      qty: 2,
      unitPrice: 10,
      lineTotal: 20,
      medicine: { id: MEDICINE_ID, name: "Napa" },
    });

    await expect(
      call(
        saleDetailsProcedure,
        { saleId: "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee" },
        { context }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await db
      .update(SaleTable)
      .set({ deletedAt: new Date("2026-12-01T00:00:00.000Z") })
      .where(eq(SaleTable.id, created.data.id));
    await expect(
      call(saleDetailsProcedure, { saleId: created.data.id }, { context })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
