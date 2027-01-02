import { call } from "@orpc/server";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CompanyPaymentTable,
  CompanyTable,
  MedicineTable,
  PurchaseItemTable,
  PurchaseTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/oRPC/orpc.types";

import {
  listPurchaseProcedure,
  purchaseCreateProcedure,
  purchaseDetailsProcedure,
  purchaseStatsProcedure,
} from "./purchase.procedure";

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
const MEDICINE_ID = "22222222-2222-4222-8222-222222222222";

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
  await db.insert(MedicineTable).values({
    id: MEDICINE_ID,
    name: "Napa",
    genericName: "Paracetamol",
    strength: "500mg",
    type: "tablet",
    baseUnit: "strip",
    companyId: COMPANY_ID,
  });
}

function createContext(db: MockDatabaseType) {
  return {
    context: {
      reqHeaders: new Headers(),
      db,
      user: { id: USER_ID },
      session: { id: "session-id" },
      permissions: [
        { level: "system", resource: "purchase", action: "create" },
      ],
      roles: [{ roleName: "ADMIN" }],
    } as unknown as ORPCContext,
  };
}

function createPurchaseInput({
  discountAmount,
  totalAmount,
  paidAmount = 50,
}: {
  discountAmount: number;
  totalAmount: number;
  paidAmount?: number;
}) {
  return {
    companyId: COMPANY_ID,
    items: [
      {
        isNew: false,
        medicineId: MEDICINE_ID,
        medicineName: "Napa",
        qtyPurchased: 4,
        costPerUnit: 25,
        sellPerUnit: 30,
      },
    ],
    discountAmount,
    totalAmount,
    paidAmount,
  };
}

describe("purchase create procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("stores the discountAmount and the net total when subtotalAmount minus discountAmount matches total", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      createPurchaseInput({ discountAmount: 10, totalAmount: 90 }),
      { context }
    );

    expect(result.data).toMatchObject({
      subtotalAmount: 100,
      discountAmount: 10,
      totalAmount: 90,
      paidAmount: 50,
    });

    const [purchase] = await db
      .select()
      .from(PurchaseTable)
      .where(eq(PurchaseTable.id, result.data.id));

    expect(purchase).toMatchObject({
      subtotalAmount: 100,
      discountAmount: 10,
      totalAmount: 90,
    });
  });

  it("creates an unpaid purchase without writing a zero payment row", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      createPurchaseInput({
        discountAmount: 0,
        totalAmount: 100,
        paidAmount: 0,
      }),
      { context }
    );

    expect(result.data.paidAmount).toBe(0);
    const payments = await db.select().from(CompanyPaymentTable);
    expect(payments).toHaveLength(0);
  });

  it("ignores a provided subtotalAmount when items are present", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      {
        ...createPurchaseInput({ discountAmount: 10, totalAmount: 90 }),
        subtotalAmount: 120,
      },
      { context }
    );

    expect(result.data).toMatchObject({
      subtotalAmount: 100,
      discountAmount: 10,
      totalAmount: 90,
    });
  });

  it("uses a provided subtotalAmount when there are no items", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      {
        companyId: COMPANY_ID,
        items: [],
        subtotalAmount: 120,
        discountAmount: 10,
        totalAmount: 110,
        paidAmount: 50,
      },
      { context }
    );

    expect(result.data).toMatchObject({
      subtotalAmount: 120,
      discountAmount: 10,
      totalAmount: 110,
    });
  });

  it("rejects a purchase whose total does not equal subtotalAmount minus discountAmount", async () => {
    const { context } = createContext(db);

    await expect(
      call(
        purchaseCreateProcedure,
        createPurchaseInput({ discountAmount: 10, totalAmount: 95 }),
        { context }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(await db.select().from(PurchaseTable)).toHaveLength(0);
  });

  it("rejects a discountAmount larger than the subtotalAmount", async () => {
    const { context } = createContext(db);

    await expect(
      call(
        purchaseCreateProcedure,
        createPurchaseInput({
          discountAmount: 120,
          totalAmount: 10,
          paidAmount: 0,
        }),
        { context }
      )
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    expect(await db.select().from(PurchaseTable)).toHaveLength(0);
  });

  it("sums item VAT into the overall purchase VAT and total", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      {
        ...createPurchaseInput({
          discountAmount: 0,
          totalAmount: 115,
          paidAmount: 0,
        }),
        items: [
          {
            isNew: false,
            medicineId: MEDICINE_ID,
            medicineName: "Napa",
            qtyPurchased: 4,
            costPerUnit: 25,
            sellPerUnit: 30,
            vatPercent: 15,
          },
        ],
      },
      { context }
    );

    expect(result.data).toMatchObject({
      subtotalAmount: 100,
      vatPercent: 15,
      vatAmount: 15,
      totalAmount: 115,
    });

    const [item] = await db.select().from(PurchaseItemTable);
    expect(item).toMatchObject({ vatPercent: 15, vatAmount: 15 });
  });

  it("allows overriding the overall VAT on the purchase", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      {
        ...createPurchaseInput({
          discountAmount: 0,
          totalAmount: 112,
          paidAmount: 0,
        }),
        items: [
          {
            isNew: false,
            medicineId: MEDICINE_ID,
            medicineName: "Napa",
            qtyPurchased: 4,
            costPerUnit: 25,
            sellPerUnit: 30,
            vatPercent: 10,
          },
        ],
        vatAmount: 12,
      },
      { context }
    );

    expect(result.data).toMatchObject({
      vatPercent: 12,
      vatAmount: 12,
      totalAmount: 112,
    });
  });

  it("derives item VAT percent from a fixed VAT amount", async () => {
    const { context } = createContext(db);

    const result = await call(
      purchaseCreateProcedure,
      {
        ...createPurchaseInput({
          discountAmount: 0,
          totalAmount: 110,
          paidAmount: 0,
        }),
        items: [
          {
            isNew: false,
            medicineId: MEDICINE_ID,
            medicineName: "Napa",
            qtyPurchased: 4,
            costPerUnit: 25,
            sellPerUnit: 30,
            vatAmount: 10,
          },
        ],
      },
      { context }
    );

    expect(result.data).toMatchObject({
      vatPercent: 10,
      vatAmount: 10,
      totalAmount: 110,
    });
    const [item] = await db.select().from(PurchaseItemTable);
    expect(item).toMatchObject({ vatPercent: 10, vatAmount: 10 });
  });
});

describe("purchase stats procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("scopes the due amount to the selected date range", async () => {
    await db.insert(PurchaseTable).values([
      {
        id: "77777777-7777-4777-8777-777777777777",
        companyId: COMPANY_ID,
        subtotalAmount: 100,
        totalAmount: 100,
        paidAmount: 40,
        createdAt: new Date("2026-01-15T00:00:00.000Z"),
      },
      {
        id: "88888888-8888-4888-8888-888888888888",
        companyId: COMPANY_ID,
        subtotalAmount: 200,
        totalAmount: 200,
        paidAmount: 50,
        createdAt: new Date("2026-03-15T00:00:00.000Z"),
      },
    ]);
    const context = createContext(db).context;

    const result = await call(
      purchaseStatsProcedure,
      {
        filter: {
          createdAt: {
            from: new Date("2026-01-01T00:00:00.000Z"),
            to: new Date("2026-01-31T23:59:59.999Z"),
          },
        },
      },
      { context }
    );

    expect(result.data).toEqual({
      totalPurchases: 100,
      dueAmount: 60,
      purchaseCount: 1,
    });
  });
});

describe("purchase list and details procedures", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("lists purchases with company, due amount, filters, and search", async () => {
    const firstId = "77777777-7777-4777-8777-777777777777";
    const secondId = "88888888-8888-4888-8888-888888888888";
    await db.insert(PurchaseTable).values([
      {
        id: firstId,
        companyId: COMPANY_ID,
        companyInvoiceNo: "INV-1",
        subtotalAmount: 100,
        totalAmount: 100,
        paidAmount: 40,
        createdAt: new Date("2026-01-10T00:00:00.000Z"),
      },
      {
        id: secondId,
        companyId: COMPANY_ID,
        companyInvoiceNo: "INV-2",
        subtotalAmount: 200,
        totalAmount: 200,
        paidAmount: 200,
        createdAt: new Date("2026-02-10T00:00:00.000Z"),
      },
    ]);
    const { context } = createContext(db);

    const listResult = await call(
      listPurchaseProcedure,
      { page: 1, limit: 20, searchFields: ["companyInvoiceNo"] },
      { context }
    );
    expect(listResult.data.meta.totalCount).toBe(2);
    expect(listResult.data.data[0]).toMatchObject({
      id: secondId,
      dueAmount: 0,
      company: { id: COMPANY_ID, name: "Square Pharma" },
    });
    expect(listResult.data.data[1]).toMatchObject({
      id: firstId,
      dueAmount: 60,
    });

    const unpaidResult = await call(
      listPurchaseProcedure,
      {
        page: 1,
        limit: 20,
        searchFields: ["companyInvoiceNo"],
        unpaidOnly: true,
      },
      { context }
    );
    expect(unpaidResult.data.data.map((purchase) => purchase.id)).toEqual([
      firstId,
    ]);

    const searchResult = await call(
      listPurchaseProcedure,
      {
        page: 1,
        limit: 20,
        search: "INV-2",
        searchFields: ["companyInvoiceNo"],
      },
      { context }
    );
    expect(searchResult.data.meta.totalCount).toBe(1);
    expect(searchResult.data.data[0]?.id).toBe(secondId);
  });

  it("returns purchase details with company and medicine items", async () => {
    const purchaseId = "77777777-7777-4777-8777-777777777777";
    const purchaseItemId = "88888888-8888-4888-8888-888888888888";
    await db.insert(PurchaseTable).values({
      id: purchaseId,
      companyId: COMPANY_ID,
      companyInvoiceNo: "INV-3",
      subtotalAmount: 50,
      totalAmount: 50,
      paidAmount: 0,
    });
    await db.insert(PurchaseItemTable).values({
      id: purchaseItemId,
      purchaseId,
      medicineId: MEDICINE_ID,
      qtyPurchased: 5,
      qtyRemaining: 5,
      costPerUnit: 10,
      sellPerUnit: 15,
    });
    const { context } = createContext(db);

    const result = await call(
      purchaseDetailsProcedure,
      { purchaseId },
      { context }
    );

    expect(result.data).toMatchObject({
      id: purchaseId,
      companyInvoiceNo: "INV-3",
      company: { id: COMPANY_ID, name: "Square Pharma" },
      items: [
        {
          id: purchaseItemId,
          qtyPurchased: 5,
          medicine: {
            id: MEDICINE_ID,
            name: "Napa",
          },
        },
      ],
    });
  });

  it("rejects details for a missing or deleted purchase", async () => {
    const purchaseId = "77777777-7777-4777-8777-777777777777";
    await db.insert(PurchaseTable).values({
      id: purchaseId,
      companyId: COMPANY_ID,
      subtotalAmount: 50,
      totalAmount: 50,
      paidAmount: 0,
      deletedAt: new Date("2026-01-01T00:00:00.000Z"),
    });
    const { context } = createContext(db);

    await expect(
      call(purchaseDetailsProcedure, { purchaseId }, { context })
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      call(
        purchaseDetailsProcedure,
        { purchaseId: "99999999-9999-4999-8999-999999999999" },
        { context }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
