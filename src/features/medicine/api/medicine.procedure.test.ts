import { call } from "@orpc/server";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import {
  CompanyTable,
  MedicineTable,
  PurchaseItemTable,
  PurchaseTable,
  UserTable,
} from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import {
  createMedicineProcedure,
  listMedicineForSearchProcedure,
  listMedicineProcedure,
  medicineStatsProcedure,
  updateMedicineProcedure,
} from "./medicine.procedure";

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
const DELETED_PURCHASE_ID = "66666666-6666-4666-8666-999999999999";
const NAPA_ID = "22222222-2222-4222-8222-222222222222";
const SECLO_ID = "33333333-3333-4333-8333-333333333333";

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
  await db.insert(PurchaseTable).values({
    id: DELETED_PURCHASE_ID,
    companyId: COMPANY_ID,
    subtotalAmount: 0,
    totalAmount: 0,
    deletedAt: new Date(2026, 0, 1),
  });
  await db.insert(MedicineTable).values([
    {
      id: NAPA_ID,
      name: "Napa",
      genericName: "Paracetamol",
      strength: "500mg",
      companyId: COMPANY_ID,
      type: "tablet",
      baseUnit: "strip",
      minimumStock: 10,
    },
    {
      id: SECLO_ID,
      name: "Seclo",
      genericName: "Omeprazole",
      strength: "20mg",
      type: "capsule",
      baseUnit: "strip",
    },
  ]);
}

type BatchSeed = {
  id: string;
  medicineId: string;
  purchaseId?: string;
  qtyPurchased: number;
  qtyRemaining: number;
  sellPerUnit: number;
  expiryDate: Date | null;
  createdAt: Date;
};

async function seedBatches(db: MockDatabaseType, batches: Array<BatchSeed>) {
  await db.insert(PurchaseItemTable).values(
    batches.map((batch) => ({
      ...batch,
      purchaseId: batch.purchaseId ?? PURCHASE_ID,
      costPerUnit: 1,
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
      permissions: [
        { level: "system", resource: "medicine", action: "manage" },
      ],
      roles: [{ roleName: "ADMIN" }],
    } as unknown as ORPCContext,
  };
}

const listInput = {
  page: 1,
  limit: 20,
  searchFields: ["name", "genericName", "strength"],
};

describe("medicine list procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("sums the remaining quantity of every in-stock batch as the stock", async () => {
    await seedBatches(db, [
      {
        id: "b1",
        medicineId: NAPA_ID,
        qtyPurchased: 100,
        qtyRemaining: 60,
        sellPerUnit: 12,
        expiryDate: new Date(2027, 5, 1),
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "b2",
        medicineId: NAPA_ID,
        qtyPurchased: 50,
        qtyRemaining: 25,
        sellPerUnit: 14,
        expiryDate: new Date(2027, 8, 1),
        createdAt: new Date(2026, 4, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const napa = data.data.find((medicine) => medicine.id === NAPA_ID);

    expect(napa?.stock).toBe(85);
  });

  it("excludes batches of purchases that are in the bin", async () => {
    await seedBatches(db, [
      {
        id: "b1",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 12,
        expiryDate: null,
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "b2",
        medicineId: NAPA_ID,
        purchaseId: DELETED_PURCHASE_ID,
        qtyPurchased: 99,
        qtyRemaining: 99,
        sellPerUnit: 99,
        expiryDate: null,
        createdAt: new Date(2025, 0, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const napa = data.data.find((medicine) => medicine.id === NAPA_ID);

    expect(napa?.stock).toBe(10);
    expect(napa?.sellPerUnit).toBe(12);
  });

  it("takes the sell price from the oldest in-stock batch", async () => {
    await seedBatches(db, [
      {
        id: "newest",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 20,
        expiryDate: new Date(2028, 0, 1),
        createdAt: new Date(2026, 6, 1),
      },
      {
        id: "oldest",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 5,
        sellPerUnit: 11,
        expiryDate: new Date(2027, 0, 1),
        createdAt: new Date(2025, 6, 1),
      },
      {
        id: "sold-out-oldest",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 0,
        sellPerUnit: 7,
        expiryDate: new Date(2027, 0, 1),
        createdAt: new Date(2025, 0, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const napa = data.data.find((medicine) => medicine.id === NAPA_ID);

    expect(napa?.sellPerUnit).toBe(11);
  });

  it("takes the sell price from the earliest-expiry batch, matching sale allocation", async () => {
    await seedBatches(db, [
      {
        id: "created-first-expires-later",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 100,
        expiryDate: new Date(2027, 11, 1),
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "created-later-expires-first",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 80,
        expiryDate: new Date(2027, 5, 1),
        createdAt: new Date(2026, 1, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const napa = data.data.find((medicine) => medicine.id === NAPA_ID);

    expect(napa?.sellPerUnit).toBe(80);
  });

  it("reports the nearest expiry date among in-stock batches", async () => {
    await seedBatches(db, [
      {
        id: "later",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 12,
        expiryDate: new Date(2028, 0, 1),
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "nearest",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 4,
        sellPerUnit: 13,
        expiryDate: new Date(2027, 1, 1),
        createdAt: new Date(2026, 1, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const napa = data.data.find((medicine) => medicine.id === NAPA_ID);

    expect(napa?.expiryDate).toEqual(new Date(2027, 1, 1));
  });

  it("reports no price and no expiry for a medicine without stock", async () => {
    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const seclo = data.data.find((medicine) => medicine.id === SECLO_ID);

    expect(seclo?.stock).toBe(0);
    expect(seclo?.sellPerUnit).toBeNull();
    expect(seclo?.expiryDate).toBeNull();
    expect(seclo?.company).toBeNull();
  });

  it("returns the company of the medicine", async () => {
    const { context } = buildContext(db);
    const { data } = await call(listMedicineProcedure, listInput, { context });
    const napa = data.data.find((medicine) => medicine.id === NAPA_ID);

    expect(napa?.company?.name).toBe("Square Pharma");
  });

  it("searches by name, generic name, and strength", async () => {
    const { context } = buildContext(db);

    const byName = await call(
      listMedicineProcedure,
      { ...listInput, search: "napa" },
      { context }
    );
    const byGeneric = await call(
      listMedicineProcedure,
      { ...listInput, search: "omeprazole" },
      { context }
    );
    const byStrength = await call(
      listMedicineProcedure,
      { ...listInput, search: "500mg" },
      { context }
    );

    expect(byName.data.data.map((medicine) => medicine.name)).toEqual(["Napa"]);
    expect(byGeneric.data.data.map((medicine) => medicine.name)).toEqual([
      "Seclo",
    ]);
    expect(byStrength.data.data.map((medicine) => medicine.name)).toEqual([
      "Napa",
    ]);
  });

  it("paginates the list", async () => {
    const { context } = buildContext(db);
    const { data } = await call(
      listMedicineProcedure,
      { ...listInput, page: 1, limit: 1 },
      { context }
    );

    expect(data.data).toHaveLength(1);
    expect(data.meta.totalCount).toBe(2);
    expect(data.meta.pageCount).toBe(2);
    expect(data.meta.nextPage).toBe(2);
  });

  it("filters to medicines inside the four month alert window, expired included", async () => {
    const soon = new Date();
    soon.setMonth(soon.getMonth() + 2);
    const later = new Date();
    later.setFullYear(later.getFullYear() + 3);

    await seedBatches(db, [
      {
        id: "soon",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 12,
        expiryDate: soon,
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "later",
        medicineId: SECLO_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 12,
        expiryDate: later,
        createdAt: new Date(2026, 0, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(
      listMedicineProcedure,
      { ...listInput, expiryAlertOnly: true },
      { context }
    );

    expect(data.data.map((medicine) => medicine.id)).toEqual([NAPA_ID]);
    expect(data.meta.totalCount).toBe(1);
  });

  it("includes already expired medicines in the alert filter", async () => {
    const past = new Date();
    past.setMonth(past.getMonth() - 1);

    await seedBatches(db, [
      {
        id: "past",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 12,
        expiryDate: past,
        createdAt: new Date(2026, 0, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(
      listMedicineProcedure,
      { ...listInput, expiryAlertOnly: true },
      { context }
    );

    expect(data.data.map((medicine) => medicine.id)).toEqual([NAPA_ID]);
  });

  it("defaults to name order when no sort is chosen", async () => {
    const { context } = buildContext(db);

    const { data } = await call(listMedicineProcedure, listInput, { context });

    expect(data.data.map((medicine) => medicine.name)).toEqual([
      "Napa",
      "Seclo",
    ]);
  });

  it("sorts by stock across the whole result set", async () => {
    await seedBatches(db, [
      {
        id: "napa-stock",
        medicineId: NAPA_ID,
        qtyPurchased: 50,
        qtyRemaining: 50,
        sellPerUnit: 12,
        expiryDate: null,
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "seclo-stock",
        medicineId: SECLO_ID,
        qtyPurchased: 5,
        qtyRemaining: 5,
        sellPerUnit: 12,
        expiryDate: null,
        createdAt: new Date(2026, 0, 1),
      },
    ]);

    const { context } = buildContext(db);

    const ascending = await call(
      listMedicineProcedure,
      { ...listInput, orderField: "stock", order: "asc" },
      { context }
    );
    const descending = await call(
      listMedicineProcedure,
      { ...listInput, orderField: "stock", order: "desc" },
      { context }
    );

    expect(ascending.data.data.map((medicine) => medicine.stock)).toEqual([
      5, 50,
    ]);
    expect(descending.data.data.map((medicine) => medicine.stock)).toEqual([
      50, 5,
    ]);
  });
});

describe("medicine create procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("creates a medicine with its catalog details", async () => {
    const { context } = buildContext(db);

    const { data } = await call(
      createMedicineProcedure,
      {
        name: "Ace",
        genericName: "Paracetamol",
        strength: "500mg",
        companyId: COMPANY_ID,
        type: "tablet",
        baseUnit: "strip",
        rackLocation: "A-1",
        minimumStock: 20,
      },
      { context }
    );

    expect(data.name).toBe("Ace");
    expect(data.minimumStock).toBe(20);

    const [stored] = await db
      .select()
      .from(MedicineTable)
      .where(eq(MedicineTable.id, data.id));

    expect(stored?.rackLocation).toBe("A-1");
  });
});

describe("medicine update procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("updates the catalog details of a medicine", async () => {
    const { context } = buildContext(db);

    const { data } = await call(
      updateMedicineProcedure,
      {
        medicineId: NAPA_ID,
        name: "Napa Extra",
        strength: "500mg+65mg",
        minimumStock: 50,
        isActive: false,
      },
      { context }
    );

    expect(data.name).toBe("Napa Extra");
    expect(data.minimumStock).toBe(50);
    expect(data.isActive).toBe(false);
  });

  it("rejects an unknown medicine", async () => {
    const { context } = buildContext(db);

    await expect(
      call(
        updateMedicineProcedure,
        {
          medicineId: "99999999-9999-4999-8999-999999999999",
          name: "Ghost",
        },
        { context }
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("medicine stats procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("counts medicines with stock expiring inside and outside the alert window", async () => {
    const soon = new Date();
    soon.setMonth(soon.getMonth() + 2);
    const later = new Date();
    later.setFullYear(later.getFullYear() + 3);
    const past = new Date();
    past.setMonth(past.getMonth() - 1);

    await seedBatches(db, [
      {
        id: "soon",
        medicineId: NAPA_ID,
        qtyPurchased: 10,
        qtyRemaining: 5,
        sellPerUnit: 12,
        expiryDate: soon,
        createdAt: new Date(2026, 0, 1),
      },
      {
        id: "past",
        medicineId: SECLO_ID,
        qtyPurchased: 10,
        qtyRemaining: 10,
        sellPerUnit: 12,
        expiryDate: past,
        createdAt: new Date(2026, 0, 1),
      },
    ]);

    const { context } = buildContext(db);
    const { data } = await call(medicineStatsProcedure, {}, { context });

    expect(data.totalMedicines).toBe(2);
    expect(data.expiringSoonCount).toBe(1);
    expect(data.expiredCount).toBe(1);
    expect(data.lowStockCount).toBe(1);
  });

  it("flags stockless medicines that set a minimum but not those without one", async () => {
    // Napa requires 10 strips and holds none. Seclo never set a minimum, so
    // holding none is not an alert.
    const { context } = buildContext(db);

    const { data } = await call(medicineStatsProcedure, {}, { context });
    const list = await call(
      listMedicineProcedure,
      { ...listInput, lowStockOnly: true },
      { context }
    );

    expect(data.lowStockCount).toBe(1);
    expect(list.data.data.map((medicine) => medicine.id)).toEqual([NAPA_ID]);
  });
});

describe("medicine error handling", () => {
  it("hides unexpected internal error messages from clients", async () => {
    const failingDb = {
      insert: () => {
        throw new Error("SQLITE secret detail");
      },
    } as unknown as MockDatabaseType;
    const { context } = buildContext(failingDb);
    const errorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    await expect(
      call(
        createMedicineProcedure,
        { name: "Napa", type: "tablet", baseUnit: "strip" },
        { context }
      )
    ).rejects.toMatchObject({
      code: "INTERNAL_SERVER_ERROR",
      message: "Something went wrong. Please try again.",
    });
    expect(errorSpy).toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe("medicine search procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seedBase(db);
  });

  it("returns active medicines with stock, price, and filters across batches", async () => {
    await db.insert(MedicineTable).values({
      id: "44444444-4444-4444-8444-444444444444",
      name: "Inactive Medicine",
      type: "tablet",
      baseUnit: "strip",
      isActive: false,
    });
    await seedBatches(db, [
      {
        id: "search-b1",
        medicineId: NAPA_ID,
        qtyPurchased: 5,
        qtyRemaining: 5,
        sellPerUnit: 12,
        expiryDate: new Date("2027-06-01T00:00:00.000Z"),
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
      },
      {
        id: "search-b2",
        medicineId: NAPA_ID,
        qtyPurchased: 9,
        qtyRemaining: 7,
        sellPerUnit: 14,
        expiryDate: new Date("2027-08-01T00:00:00.000Z"),
        createdAt: new Date("2026-02-01T00:00:00.000Z"),
      },
    ]);

    const result = await call(
      listMedicineForSearchProcedure,
      listInput,
      buildContext(db)
    );

    expect(result.data.map((medicine) => medicine.name)).toEqual([
      "Napa",
      "Seclo",
    ]);
    const napa = result.data.find((medicine) => medicine.id === NAPA_ID);
    expect(napa).toMatchObject({ stock: 12, sellPerUnit: 12 });
  });

  it("filters search results by company and search text", async () => {
    const byCompany = await call(
      listMedicineForSearchProcedure,
      { ...listInput, filter: { companyId: COMPANY_ID } },
      buildContext(db)
    );
    const bySearch = await call(
      listMedicineForSearchProcedure,
      { ...listInput, search: "omeprazole" },
      buildContext(db)
    );

    expect(byCompany.data.map((medicine) => medicine.id)).toEqual([NAPA_ID]);
    expect(bySearch.data.map((medicine) => medicine.id)).toEqual([SECLO_ID]);
  });
});
