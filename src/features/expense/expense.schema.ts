import z from "zod";

import { EXPENSE_CATEGORY } from "#/db/schemas/enums/enum-values";
import { ExpenseCategoryEnumSchema } from "#/db/schemas/enums/zod-db-enums";
import type { ExpenseCategoryEnumType } from "#/db/schemas/enums/zod-db-enums";

const amountSchema = z.preprocess(
  (value) =>
    value === "" || value === null || value === undefined ? undefined : value,
  z.coerce
    .number({ error: "Amount is required" })
    .positive("Amount must be greater than 0")
);

export const expenseCreateSchema = z.object({
  category: ExpenseCategoryEnumSchema,
  amount: amountSchema,
  note: z.string().max(500, "Note is too long").optional(),
});
export type ExpenseCreateType = z.infer<typeof expenseCreateSchema>;
export type ExpenseCreateInputType = z.input<typeof expenseCreateSchema>;

export const expenseUpdateSchema = expenseCreateSchema.partial().extend({
  expenseId: z.uuid(),
});
export type ExpenseUpdateType = z.infer<typeof expenseUpdateSchema>;
export type ExpenseUpdateInputType = z.input<typeof expenseUpdateSchema>;

export const expenseCategoryLabels: Record<ExpenseCategoryEnumType, string> = {
  electricity: "Electricity bill",
  rent: "Rent",
  packing: "Packing",
  snacks: "Snacks",
  transport: "Transport",
  internet: "Internet",
  water: "Water",
  gas: "Gas",
  cleaning: "Cleaning",
  maintenance: "Maintenance & repairs",
  stationery: "Stationery",
  marketing: "Marketing",
  other: "Other",
};

export const expenseCategoryOptions = EXPENSE_CATEGORY.map((value) => ({
  value,
  label: expenseCategoryLabels[value],
}));
