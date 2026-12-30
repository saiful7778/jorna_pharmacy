import { relations, sql } from "drizzle-orm";
import {
  check,
  foreignKey,
  index,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import {
  createInsertSchema,
  createSelectSchema,
  createUpdateSchema,
} from "drizzle-zod";
import z from "zod";

import {
  db_created_at,
  db_id,
  db_money,
  db_soft_delete,
  db_updated_at,
} from "#/db/utils/db-utils";

import { ExpenseCategoryEnum } from "../enums/db-enums";
import { UserTable } from "./user";

export const ExpenseTable = sqliteTable(
  "expenses",
  {
    id: db_id,
    category: ExpenseCategoryEnum("category").notNull(),
    amount: db_money("amount").notNull(),
    note: text("note"),
    createdBy: text("created_by"),
    ...db_soft_delete,
    createdAt: db_created_at,
    updatedAt: db_updated_at,
  },
  (table) => [
    foreignKey({
      name: "expense_createdBy_fkey",
      columns: [table.createdBy],
      foreignColumns: [UserTable.id],
    }).onDelete("set null"),
    check("expense_amount_chk", sql`${table.amount} > 0`),
    index("expense_category_idx").on(table.category),
    index("expense_createdAt_idx").on(table.createdAt),
    index("expense_createdBy_idx").on(table.createdBy),
  ]
);

export const ExpenseRelations = relations(ExpenseTable, ({ one }) => ({
  createdByUser: one(UserTable, {
    fields: [ExpenseTable.createdBy],
    references: [UserTable.id],
    relationName: "ExpenseToCreatedBy",
  }),
}));

export const insertExpenseSchema = createInsertSchema(ExpenseTable, {
  amount: z.number().positive(),
  createdBy: z.uuid().nullish(),
}).omit({
  id: true,
  deletedAt: true,
  deletedBy: true,
  createdAt: true,
  updatedAt: true,
});
export const selectExpenseSchema = createSelectSchema(ExpenseTable, {
  id: z.uuid(),
  createdBy: z.uuid().nullish(),
});
export const updateExpenseSchema = createUpdateSchema(ExpenseTable, {
  amount: z.number().positive().optional(),
  createdBy: z.uuid().nullish(),
}).omit({
  id: true,
  deletedAt: true,
  deletedBy: true,
  createdAt: true,
  updatedAt: true,
});

export type ExpenseDataModel = typeof ExpenseTable.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;
export type SelectExpense = z.infer<typeof selectExpenseSchema>;
export type UpdateExpense = z.infer<typeof updateExpenseSchema>;
