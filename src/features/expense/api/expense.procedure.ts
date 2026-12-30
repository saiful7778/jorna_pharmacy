import { implement, ORPCError } from "@orpc/server";
import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { getApiMessages } from "#/constant/apiMessage";
import { ExpenseTable } from "#/db/schemas";
import { buildPaginateOptions, buildPaginationMeta } from "#/db/utils";
import {
  authMiddleware,
  userPermissionMiddleware,
} from "#/oRPC/middleware/auth.middleware";
import { errorMiddleware } from "#/oRPC/middleware/error.middleware";
import type { ORPCContext } from "#/types/orpc.types";
import { apiResponse } from "#/utils/apiResponse";

import { expenseContract } from "./expense.contract";

export const expenseImpl = implement(expenseContract)
  .$context<ORPCContext>()
  .use(authMiddleware)
  .use(errorMiddleware);

export const listExpenseProcedure = expenseImpl.list
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "expense", action: "manage" },
      { level: "system", resource: "expense", action: "list" },
    ])
  )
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

    const expenseWhere = and(isNull(ExpenseTable.deletedAt), where);

    const [totalCountResult, expenses] = await Promise.all([
      context.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(ExpenseTable)
        .where(expenseWhere),
      context.db
        .select({
          id: ExpenseTable.id,
          category: ExpenseTable.category,
          amount: ExpenseTable.amount,
          note: ExpenseTable.note,
          createdAt: ExpenseTable.createdAt,
        })
        .from(ExpenseTable)
        .where(expenseWhere)
        .orderBy(desc(ExpenseTable.createdAt), orderBy)
        .limit(limit)
        .offset(offset),
    ]);

    const totalCount = Number(totalCountResult[0]?.count ?? 0);

    return apiResponse(getApiMessages().EXPENSE.GET_ALL, {
      meta: buildPaginationMeta(totalCount, expenses.length, page, limit),
      data: expenses,
    });
  });

export const expenseStatsProcedure = expenseImpl.stats
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "expense", action: "manage" },
      { level: "system", resource: "expense", action: "read" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { where } = buildPaginateOptions(
      {
        category: ExpenseTable.category,
        createdAt: ExpenseTable.createdAt,
      },
      input
    );

    const expenseWhere = and(isNull(ExpenseTable.deletedAt), where);

    const [totals, byCategory] = await Promise.all([
      context.db
        .select({
          totalAmount: sql<number>`COALESCE(SUM(${ExpenseTable.amount}), 0)`,
          expenseCount: sql<number>`COUNT(*)`,
        })
        .from(ExpenseTable)
        .where(expenseWhere),
      context.db
        .select({
          category: ExpenseTable.category,
          amount: sql<number>`COALESCE(SUM(${ExpenseTable.amount}), 0)`,
          count: sql<number>`COUNT(*)`,
        })
        .from(ExpenseTable)
        .where(expenseWhere)
        .groupBy(ExpenseTable.category)
        .orderBy(desc(sql`SUM(${ExpenseTable.amount})`)),
    ]);

    return apiResponse(getApiMessages().EXPENSE.GET_STATS, {
      totalAmount: Number(totals[0]?.totalAmount ?? 0),
      expenseCount: Number(totals[0]?.expenseCount ?? 0),
      byCategory: byCategory.map((row) => ({
        category: row.category,
        amount: Number(row.amount),
        count: Number(row.count),
      })),
    });
  });

export const createExpenseProcedure = expenseImpl.create
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "expense", action: "manage" },
      { level: "system", resource: "expense", action: "create" },
    ])
  )
  .handler(async ({ context, input }) => {
    const [expense] = await context.db
      .insert(ExpenseTable)
      .values({
        category: input.category,
        amount: input.amount,
        note: input.note?.trim() || null,
        createdBy: context.user.id,
      })
      .returning({
        id: ExpenseTable.id,
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      });

    if (!expense) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().EXPENSE.NOT_CREATE,
      });
    }

    return apiResponse(getApiMessages().EXPENSE.CREATE, expense);
  });

export const updateExpenseProcedure = expenseImpl.update
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "expense", action: "manage" },
      { level: "system", resource: "expense", action: "update" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const { expenseId } = input;

    const [existingExpense] = await context.db
      .select({
        id: ExpenseTable.id,
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      })
      .from(ExpenseTable)
      .where(
        and(eq(ExpenseTable.id, expenseId), isNull(ExpenseTable.deletedAt))
      )
      .limit(1);

    if (!existingExpense) {
      throw errors.NOT_FOUND();
    }

    const values: Partial<typeof ExpenseTable.$inferInsert> = {
      ...(input.category !== undefined && { category: input.category }),
      ...(input.amount !== undefined && { amount: input.amount }),
      ...(input.note !== undefined && { note: input.note.trim() || null }),
    };

    if (Object.keys(values).length === 0) {
      return apiResponse(getApiMessages().EXPENSE.UPDATE, existingExpense);
    }

    const [updatedExpense] = await context.db
      .update(ExpenseTable)
      .set(values)
      .where(eq(ExpenseTable.id, expenseId))
      .returning({
        id: ExpenseTable.id,
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      });

    if (!updatedExpense) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().EXPENSE.NOT_UPDATE,
      });
    }

    return apiResponse(getApiMessages().EXPENSE.UPDATE, updatedExpense);
  });

export const deleteExpenseProcedure = expenseImpl.delete
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "expense", action: "manage" },
      { level: "system", resource: "expense", action: "delete" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const [deletedExpense] = await context.db
      .update(ExpenseTable)
      .set({ deletedAt: new Date(), deletedBy: context.user.id })
      .where(
        and(
          eq(ExpenseTable.id, input.expenseId),
          isNull(ExpenseTable.deletedAt)
        )
      )
      .returning({
        id: ExpenseTable.id,
        category: ExpenseTable.category,
        amount: ExpenseTable.amount,
        note: ExpenseTable.note,
        createdAt: ExpenseTable.createdAt,
      });

    if (!deletedExpense) {
      throw errors.NOT_FOUND();
    }

    return apiResponse(getApiMessages().EXPENSE.DELETE, deletedExpense);
  });
