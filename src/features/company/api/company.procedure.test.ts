import { call } from "@orpc/server";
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
  companyCreateProcedure,
  companyDetailsProcedure,
  listCompanyForSearchProcedure,
  listCompanyProcedure,
  updateCompanyProcedure,
} from "./company.procedure";

vi.mock("#/oRPC/middleware/auth.middleware", async () => {
  const { os } = await import("@orpc/server");
  const passThrough = os.middleware(({ next }) => next());

  return {
    authMiddleware: passThrough,
    userPermissionMiddleware: () => passThrough,
  };
});

const USER_ID = "11111111-1111-4111-8111-111111111111";
const SQUARE_ID = "55555555-5555-4555-8555-555555555555";
const BEXIMCO_ID = "66666666-6666-4666-8666-666666666666";

async function seed(db: MockDatabaseType) {
  await db.insert(UserTable).values({
    id: USER_ID,
    name: "John",
    email: "john@mail.com",
    role: "ADMIN",
  });
  await db.insert(CompanyTable).values([
    { id: SQUARE_ID, name: "Square Pharma" },
    { id: BEXIMCO_ID, name: "Beximco" },
  ]);
  await db.insert(PurchaseTable).values([
    {
      companyId: SQUARE_ID,
      subtotalAmount: 100,
      totalAmount: 100,
      paidAmount: 40,
    },
    {
      companyId: BEXIMCO_ID,
      subtotalAmount: 200,
      totalAmount: 200,
      paidAmount: 0,
    },
  ]);
}

function buildContext(db: MockDatabaseType) {
  return {
    context: {
      reqHeaders: new Headers(),
      db,
      user: { id: USER_ID },
      session: { id: "session-id" },
      permissions: [{ level: "system", resource: "company", action: "list" }],
      roles: [{ roleName: "ADMIN" }],
    } as unknown as ORPCContext,
  };
}

describe("company list procedure", () => {
  let db: MockDatabaseType;

  beforeEach(async () => {
    db = await createTestDatabase();
    await seed(db);
  });

  it("calculates each company's due amount from purchases minus paid", async () => {
    const listResult = await call(
      listCompanyProcedure,
      { page: 1, limit: 20 },
      buildContext(db)
    );

    const square = listResult.data.data.find((row) => row.id === SQUARE_ID);
    const beximco = listResult.data.data.find((row) => row.id === BEXIMCO_ID);

    expect(square?.dueAmount).toBe(60);
    expect(beximco?.dueAmount).toBe(200);
  });

  it("counts only companies that match the search", async () => {
    const listResult = await call(
      listCompanyProcedure,
      {
        page: 1,
        limit: 20,
        search: "Square",
        searchFields: ["name"],
      },
      buildContext(db)
    );

    expect(listResult.data.data).toHaveLength(1);
    expect(listResult.data.meta.totalCount).toBe(1);
  });

  it("returns only active, non-deleted companies for search", async () => {
    await db.insert(CompanyTable).values([
      {
        id: "77777777-7777-4777-8777-777777777777",
        name: "Hidden Pharma",
        isActive: false,
      },
      {
        id: "88888888-8888-4888-8888-888888888888",
        name: "Gone Pharma",
        deletedAt: new Date("2026-01-01T00:00:00.000Z"),
      },
    ]);

    const allResult = await call(
      listCompanyForSearchProcedure,
      { page: 1, limit: 20, searchFields: ["name"] },
      buildContext(db)
    );
    const searchResult = await call(
      listCompanyForSearchProcedure,
      {
        page: 1,
        limit: 20,
        search: "Square",
        searchFields: ["name"],
      },
      buildContext(db)
    );

    expect(allResult.data.map((company) => company.name)).toEqual([
      "Beximco",
      "Square Pharma",
    ]);
    expect(searchResult.data).toHaveLength(1);
    expect(searchResult.data[0]?.id).toBe(SQUARE_ID);
  });

  it("creates a company", async () => {
    const createResult = await call(
      companyCreateProcedure,
      { name: "New Pharma", phone: "01711111111", address: "Dhaka" },
      buildContext(db)
    );

    expect(createResult.data).toMatchObject({
      name: "New Pharma",
      phone: "01711111111",
      address: "Dhaka",
    });
    const stored = await db.select().from(CompanyTable);
    expect(stored.some((company) => company.id === createResult.data.id)).toBe(
      true
    );
  });

  it("updates a company and rejects an unknown one", async () => {
    const updateResult = await call(
      updateCompanyProcedure,
      {
        companyId: SQUARE_ID,
        name: "Square Updated",
        phone: "01811111111",
      },
      buildContext(db)
    );

    expect(updateResult.data).toMatchObject({
      id: SQUARE_ID,
      name: "Square Updated",
      phone: "01811111111",
    });

    await expect(
      call(
        updateCompanyProcedure,
        { companyId: "99999999-9999-4999-8999-999999999999", name: "Ghost" },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("returns company details with purchase and payment summary", async () => {
    await db.insert(CompanyPaymentTable).values({
      companyId: SQUARE_ID,
      amount: 40,
    });

    const result = await call(
      companyDetailsProcedure,
      { companyId: SQUARE_ID },
      buildContext(db)
    );

    expect(result.data).toMatchObject({
      id: SQUARE_ID,
      name: "Square Pharma",
      summary: {
        totalPurchases: 100,
        totalPaid: 40,
        dueAmount: 60,
        purchaseCount: 1,
        paymentCount: 1,
      },
    });
    expect(result.data.summary.lastPurchaseAt).toBeInstanceOf(Date);
  });

  it("rejects company details for an unknown company", async () => {
    await expect(
      call(
        companyDetailsProcedure,
        { companyId: "99999999-9999-4999-8999-999999999999" },
        buildContext(db)
      )
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
