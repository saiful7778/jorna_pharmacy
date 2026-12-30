import z from "zod";

import { getApiMessages } from "#/constant/apiMessage";
import { selectExpenseSchema } from "#/db/schemas";
import { ExpenseCategoryEnumSchema } from "#/db/schemas/enums/zod-db-enums";
import { apiOutputSchema } from "#/lib/zod-schemas/apiOutputSchema";
import { paginateInputSchema } from "#/lib/zod-schemas/paginateInputSchema";
import { paginateOutputSchema } from "#/lib/zod-schemas/paginateOutputSchema";
import { baseContract } from "#/oRPC/orpc.contract-base";
import type { InferContractRouterType } from "#/types/orpc.types";

import { expenseCreateSchema, expenseUpdateSchema } from "../expense.schema";

const expenseBaseContract = baseContract.errors({
  NOT_FOUND: { status: 404, message: getApiMessages().EXPENSE.NOT_FOUND },
});

const expenseBinContract = expenseBaseContract.errors({
  NOT_IN_BIN: { status: 409, message: getApiMessages().EXPENSE.NOT_IN_BIN },
});

const tags = ["Finance", "Expenses"] as const;

const expenseResponseSchema = selectExpenseSchema.pick({
  id: true,
  category: true,
  amount: true,
  note: true,
  createdAt: true,
});

const dateRangeSchema = z.object({
  from: z.coerce.date().describe("Created at from date").optional(),
  to: z.coerce.date().describe("Created at to date").optional(),
});

const listExpenseContract = expenseBaseContract
  .route({
    method: "GET",
    path: "/finance/expenses/list",
    description: "List recorded expenses",
    tags,
  })
  .input(
    paginateInputSchema<typeof selectExpenseSchema>({
      searchFields: ["note"],
      orderFields: ["amount", "createdAt"],
      filter: z.object({
        category: z.array(ExpenseCategoryEnumSchema).optional(),
        createdAt: dateRangeSchema.optional(),
      }),
    })
  )
  .output(apiOutputSchema(paginateOutputSchema(expenseResponseSchema)));
export type ListExpenseContractType = InferContractRouterType<
  typeof listExpenseContract
>;

const expenseStatsContract = expenseBaseContract
  .route({
    method: "GET",
    path: "/finance/expenses/stats",
    description: "Get expense totals and category breakdown",
    tags,
  })
  .input(
    z.object({
      filter: z
        .object({
          category: z.array(ExpenseCategoryEnumSchema).optional(),
          createdAt: dateRangeSchema.optional(),
        })
        .optional(),
    })
  )
  .output(
    apiOutputSchema(
      z.object({
        totalAmount: z.number(),
        expenseCount: z.number(),
        byCategory: z.array(
          z.object({
            category: ExpenseCategoryEnumSchema,
            amount: z.number(),
            count: z.number(),
          })
        ),
      })
    )
  );
export type ExpenseStatsContractType = InferContractRouterType<
  typeof expenseStatsContract
>;

const createExpenseContract = expenseBaseContract
  .route({
    method: "POST",
    path: "/finance/expenses/create",
    description: "Record an expense",
    tags,
  })
  .input(expenseCreateSchema)
  .output(apiOutputSchema(expenseResponseSchema));
export type CreateExpenseContractType = InferContractRouterType<
  typeof createExpenseContract
>;

const updateExpenseContract = expenseBaseContract
  .route({
    method: "POST",
    path: "/finance/expenses/update",
    description: "Update an expense",
    tags,
  })
  .input(expenseUpdateSchema)
  .output(apiOutputSchema(expenseResponseSchema));
export type UpdateExpenseContractType = InferContractRouterType<
  typeof updateExpenseContract
>;

const deleteExpenseContract = expenseBaseContract
  .route({
    method: "DELETE",
    path: "/finance/expenses/delete",
    description: "Move an expense to the bin (soft delete)",
    tags,
  })
  .input(z.object({ expenseId: z.uuid() }))
  .output(apiOutputSchema(expenseResponseSchema));
export type DeleteExpenseContractType = InferContractRouterType<
  typeof deleteExpenseContract
>;

const expenseBinResponseSchema = expenseResponseSchema.extend({
  deletedAt: z.date().nullable(),
});

const listExpenseBinContract = expenseBinContract
  .route({
    method: "GET",
    path: "/finance/expenses/bin",
    description: "List expenses in the bin",
    tags,
  })
  .input(
    paginateInputSchema<typeof selectExpenseSchema>({
      searchFields: ["note"],
      orderFields: ["amount", "createdAt"],
      filter: z.object({
        category: z.array(ExpenseCategoryEnumSchema).optional(),
        createdAt: dateRangeSchema.optional(),
      }),
    })
  )
  .output(apiOutputSchema(paginateOutputSchema(expenseBinResponseSchema)));
export type ListExpenseBinContractType = InferContractRouterType<
  typeof listExpenseBinContract
>;

const deleteAllExpenseContract = expenseBaseContract
  .route({
    method: "DELETE",
    path: "/finance/expenses/delete-all",
    description: "Move multiple expenses to the bin (soft delete)",
    tags,
  })
  .input(z.object({ expenseIds: z.array(z.uuid()).min(1).max(50) }))
  .output(apiOutputSchema(z.object({ count: z.number() })));

const restoreExpenseContract = expenseBinContract
  .route({
    method: "POST",
    path: "/finance/expenses/restore",
    description: "Restore an expense from the bin",
    tags,
  })
  .input(z.object({ expenseId: z.uuid() }))
  .output(apiOutputSchema(expenseResponseSchema));

const restoreAllExpenseContract = expenseBinContract
  .route({
    method: "POST",
    path: "/finance/expenses/restore-all",
    description: "Restore multiple expenses from the bin",
    tags,
  })
  .input(z.object({ expenseIds: z.array(z.uuid()).min(1).max(50) }))
  .output(apiOutputSchema(z.object({ count: z.number() })));

const removeExpenseContract = expenseBinContract
  .route({
    method: "DELETE",
    path: "/finance/expenses/remove",
    description: "Permanently delete an expense that is in the bin",
    tags,
  })
  .input(z.object({ expenseId: z.uuid() }))
  .output(apiOutputSchema(expenseResponseSchema));

const removeAllExpenseContract = expenseBinContract
  .route({
    method: "DELETE",
    path: "/finance/expenses/remove-all",
    description: "Permanently delete multiple expenses that are in the bin",
    tags,
  })
  .input(z.object({ expenseIds: z.array(z.uuid()).min(1).max(50) }))
  .output(apiOutputSchema(z.object({ count: z.number() })));

export const expenseContract = {
  list: listExpenseContract,
  listBin: listExpenseBinContract,
  stats: expenseStatsContract,
  create: createExpenseContract,
  update: updateExpenseContract,
  delete: deleteExpenseContract,
  deleteAll: deleteAllExpenseContract,
  restore: restoreExpenseContract,
  restoreAll: restoreAllExpenseContract,
  remove: removeExpenseContract,
  removeAll: removeAllExpenseContract,
};
