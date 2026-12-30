import { ORPCError } from "@orpc/server";
import { and, desc, eq, inArray, isNotNull, isNull } from "drizzle-orm";

import { getApiMessages } from "#/constant/apiMessage";
import { ExpenseTable } from "#/db/schemas";
import { buildPaginateOptions, buildPaginationMeta } from "#/db/utils";
import { userPermissionMiddleware } from "#/oRPC/middleware/auth.middleware";
import { apiResponse } from "#/utils/apiResponse";

import { expenseImpl } from "./expense.procedure";

const expenseDeletePermission = [
  {
    level: "system" as const,
    resource: "expense" as const,
    action: "manage" as const,
  },
  {
    level: "system" as const,
    resource: "expense" as const,
    action: "delete" as const,
  },
];

export const listExpenseBinProcedure = expenseImpl.listBin
  .use(userPermissionMiddleware(expenseDeletePermission))
  .handler(async ({ context, input }) => {
    const { where, page, orderBy, offset, limit } = buildPaginateOptions(
      {
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      },
      input
    );

    const binWhere = and(isNotNull(ExpenseTable.deletedAt), where);

    const [totalCount, expenses] = await Promise.all([
      context.db.$count(ExpenseTable, binWhere),
      context.db
        .select({
          id: ExpenseTable.id,
          category: ExpenseTable.category,
          amount: ExpenseTable.amount,
          note: ExpenseTable.note,
          createdAt: ExpenseTable.createdAt,

          deletedAt: ExpenseTable.deletedAt,
        })
        .from(ExpenseTable)
        .where(binWhere)
        .orderBy(desc(ExpenseTable.deletedAt), orderBy)
        .limit(limit)
        .offset(offset),
    ]);

    return apiResponse(getApiMessages().EXPENSE.GET_ALL_BIN, {
      meta: buildPaginationMeta(totalCount, expenses.length, page, limit),
      data: expenses,
    });
  });

export const deleteAllExpenseProcedure = expenseImpl.deleteAll
  .use(userPermissionMiddleware(expenseDeletePermission))
  .handler(async ({ context, input, errors }) => {
    const expenseIds = [...new Set(input.expenseIds)];

    const activeExpenses = await context.db
      .select({ id: ExpenseTable.id })
      .from(ExpenseTable)
      .where(
        and(
          inArray(ExpenseTable.id, expenseIds),
          isNull(ExpenseTable.deletedAt)
        )
      );

    if (activeExpenses.length !== expenseIds.length) {
      throw errors.NOT_FOUND();
    }

    const deletedExpenses = await context.db
      .update(ExpenseTable)
      .set({ deletedAt: new Date(), deletedBy: context.user.id })
      .where(
        and(
          inArray(ExpenseTable.id, expenseIds),
          isNull(ExpenseTable.deletedAt)
        )
      )
      .returning({ id: ExpenseTable.id });

    return apiResponse(getApiMessages().EXPENSE.DELETE_ALL, {
      count: deletedExpenses.length,
    });
  });

export const restoreExpenseProcedure = expenseImpl.restore
  .use(userPermissionMiddleware(expenseDeletePermission))
  .handler(async ({ context, input, errors }) => {
    const [binExpense] = await context.db
      .select({ id: ExpenseTable.id })
      .from(ExpenseTable)
      .where(
        and(
          eq(ExpenseTable.id, input.expenseId),
          isNotNull(ExpenseTable.deletedAt)
        )
      )
      .limit(1);

    if (!binExpense) {
      throw errors.NOT_IN_BIN();
    }

    const [restoredExpense] = await context.db
      .update(ExpenseTable)
      .set({ deletedAt: null, deletedBy: null })
      .where(eq(ExpenseTable.id, input.expenseId))
      .returning({
        id: ExpenseTable.id,
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      });

    if (!restoredExpense) {
      throw errors.NOT_IN_BIN();
    }

    return apiResponse(getApiMessages().EXPENSE.RESTORE, restoredExpense);
  });

export const restoreAllExpenseProcedure = expenseImpl.restoreAll
  .use(userPermissionMiddleware(expenseDeletePermission))
  .handler(async ({ context, input, errors }) => {
    const expenseIds = [...new Set(input.expenseIds)];

    const binExpenses = await context.db
      .select({ id: ExpenseTable.id })
      .from(ExpenseTable)
      .where(
        and(
          inArray(ExpenseTable.id, expenseIds),
          isNotNull(ExpenseTable.deletedAt)
        )
      );

    if (binExpenses.length !== expenseIds.length) {
      throw errors.NOT_IN_BIN();
    }

    const restoredExpenses = await context.db
      .update(ExpenseTable)
      .set({ deletedAt: null, deletedBy: null })
      .where(inArray(ExpenseTable.id, expenseIds))
      .returning({ id: ExpenseTable.id });

    return apiResponse(getApiMessages().EXPENSE.RESTORE_ALL, {
      count: restoredExpenses.length,
    });
  });

export const removeExpenseProcedure = expenseImpl.remove
  .use(userPermissionMiddleware(expenseDeletePermission))
  .handler(async ({ context, input, errors }) => {
    const [binExpense] = await context.db
      .select({ id: ExpenseTable.id })
      .from(ExpenseTable)
      .where(
        and(
          eq(ExpenseTable.id, input.expenseId),
          isNotNull(ExpenseTable.deletedAt)
        )
      )
      .limit(1);

    if (!binExpense) {
      throw errors.NOT_IN_BIN();
    }

    const [removedExpense] = await context.db
      .delete(ExpenseTable)
      .where(eq(ExpenseTable.id, input.expenseId))
      .returning({
        id: ExpenseTable.id,
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      });

    if (!removedExpense) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().EXPENSE.NOT_DELETE,
      });
    }

    return apiResponse(getApiMessages().EXPENSE.REMOVE, removedExpense);
  });

export const removeAllExpenseProcedure = expenseImpl.removeAll
  .use(userPermissionMiddleware(expenseDeletePermission))
  .handler(async ({ context, input, errors }) => {
    const expenseIds = [...new Set(input.expenseIds)];

    const binExpenses = await context.db
      .select({ id: ExpenseTable.id })
      .from(ExpenseTable)
      .where(
        and(
          inArray(ExpenseTable.id, expenseIds),
          isNotNull(ExpenseTable.deletedAt)
        )
      );

    if (binExpenses.length !== expenseIds.length) {
      throw errors.NOT_IN_BIN();
    }

    const removedExpenses = await context.db
      .delete(ExpenseTable)
      .where(inArray(ExpenseTable.id, expenseIds))
      .returning({ id: ExpenseTable.id });

    return apiResponse(getApiMessages().EXPENSE.REMOVE_ALL, {
      count: removedExpenses.length,
    });
  });
