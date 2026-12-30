import { call } from "@orpc/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "#/db/clients/drizzle-client.mock";
import type { MockDatabaseType } from "#/db/clients/drizzle-client.mock";
import { UserTable } from "#/db/schemas";
import type { ORPCContext } from "#/types/orpc.types";

import { expenseCreateSchema } from "../expense.schema";
import {
  createExpenseProcedure,
  deleteExpenseProcedure,
  expenseStatsProcedure,
  listExpenseProcedure,
  updateExpenseProcedure,
} from "./expense.procedure";
import {
  deleteAllExpenseProcedure,
  listExpenseBinProcedure,
  removeAllExpenseProcedure,
  removeExpenseProcedure,
  restoreAllExpenseProcedure,
  restoreExpenseProcedure,
} from "./expenseDelete.procedure";

vi.mock("#/oRPC/middleware/auth.middleware", async () => {
  const { os } = await import("@orpc/server");
  const passThrough = os.middleware(({ next }) => next());

  return {
    authMiddleware: passThrough,
    userPermissionMiddleware: () => passThrough,
  };
});

const USER_ID = "11111111-1111-4111-8111-111111111111";

function buildContext(db: MockDatabaseType) {
  return {
    context: {
      reqHeaders: new Headers(),
      db,
      user: { id: USER_ID, timezone: "Asia/Dhaka" },
      session: { id: "session-id" },
      permissions: [{ level: "system", resource: "expense", action: "manage" }],
      roles: [{ roleName: "ADMIN" }],
    } as unknown as ORPCContext,
  };
}

describe("expense procedures", () => {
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

  it("creates, lists, updates and soft deletes expenses", async () => {
    const { context } = buildContext(db);

    const created = await call(
      createExpenseProcedure,
      { category: "electricity", amount: 250, note: "October bill" },
      { context }
    );

    const listed = await call(
      listExpenseProcedure,
      {
        page: 1,
        limit: 20,
        search: "october",
        searchFields: ["note"],
      },
      { context }
    );

    expect(listed.data.meta.totalCount).toBe(1);
    expect(listed.data.data[0]).toMatchObject({
      id: created.data.id,
      category: "electricity",
      amount: 250,
      note: "October bill",
    });

    const updated = await call(
      updateExpenseProcedure,
      {
        expenseId: created.data.id,
        category: "rent",
        amount: 300,
        note: "Updated rent",
      },
      { context }
    );

    expect(updated.data).toMatchObject({
      category: "rent",
      amount: 300,
      note: "Updated rent",
    });

    await call(
      deleteExpenseProcedure,
      { expenseId: created.data.id },
      { context }
    );

    const afterDelete = await call(
      listExpenseProcedure,
      { page: 1, limit: 20 },
      { context }
    );

    expect(afterDelete.data.meta.totalCount).toBe(0);
  });

  it("totals expenses and groups the stats by category", async () => {
    const { context } = buildContext(db);

    await call(
      createExpenseProcedure,
      { category: "electricity", amount: 250 },
      { context }
    );
    await call(
      createExpenseProcedure,
      { category: "snacks", amount: 50 },
      { context }
    );
    await call(
      createExpenseProcedure,
      { category: "packing", amount: 100 },
      { context }
    );

    const stats = await call(expenseStatsProcedure, {}, { context });

    expect(stats.data).toEqual({
      totalAmount: 400,
      expenseCount: 3,
      byCategory: [
        { category: "electricity", amount: 250, count: 1 },
        { category: "packing", amount: 100, count: 1 },
        { category: "snacks", amount: 50, count: 1 },
      ],
    });

    const filtered = await call(
      expenseStatsProcedure,
      { filter: { category: ["electricity", "snacks"] } },
      { context }
    );

    expect(filtered.data).toEqual({
      totalAmount: 300,
      expenseCount: 2,
      byCategory: [
        { category: "electricity", amount: 250, count: 1 },
        { category: "snacks", amount: 50, count: 1 },
      ],
    });
  });

  it("lists bin expenses, restores them and permanently removes them", async () => {
    const { context } = buildContext(db);

    const first = await call(
      createExpenseProcedure,
      { category: "rent", amount: 1000 },
      { context }
    );
    const second = await call(
      createExpenseProcedure,
      { category: "packing", amount: 200 },
      { context }
    );

    await call(
      deleteExpenseProcedure,
      { expenseId: first.data.id },
      { context }
    );
    await call(
      deleteExpenseProcedure,
      { expenseId: second.data.id },
      { context }
    );

    const bin = await call(
      listExpenseBinProcedure,
      { page: 1, limit: 20 },
      { context }
    );

    expect(bin.data.meta.totalCount).toBe(2);
    expect(bin.data.data[0]?.deletedAt).toBeInstanceOf(Date);

    const restored = await call(
      restoreExpenseProcedure,
      { expenseId: first.data.id },
      { context }
    );
    expect(restored.data.id).toBe(first.data.id);

    const restoredAll = await call(
      restoreAllExpenseProcedure,
      { expenseIds: [second.data.id] },
      { context }
    );
    expect(restoredAll.data.count).toBe(1);

    await call(
      deleteAllExpenseProcedure,
      { expenseIds: [first.data.id, second.data.id] },
      { context }
    );

    const afterBulkDelete = await call(
      listExpenseBinProcedure,
      { page: 1, limit: 20 },
      { context }
    );
    expect(afterBulkDelete.data.meta.totalCount).toBe(2);

    const removed = await call(
      removeExpenseProcedure,
      { expenseId: first.data.id },
      { context }
    );
    expect(removed.data.id).toBe(first.data.id);

    const removedAll = await call(
      removeAllExpenseProcedure,
      { expenseIds: [second.data.id] },
      { context }
    );
    expect(removedAll.data.count).toBe(1);

    const emptyBin = await call(
      listExpenseBinProcedure,
      { page: 1, limit: 20 },
      { context }
    );
    expect(emptyBin.data.meta.totalCount).toBe(0);
  });

  it("rejects empty or non-positive amounts", () => {
    expect(
      expenseCreateSchema.safeParse({ category: "other", amount: "" }).success
    ).toBe(false);
    expect(
      expenseCreateSchema.safeParse({ category: "other", amount: 0 }).success
    ).toBe(false);
  });
});
