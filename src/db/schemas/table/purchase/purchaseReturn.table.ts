import { relations } from "drizzle-orm";
import { foreignKey, index, sqliteTable, text } from "drizzle-orm/sqlite-core";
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

import { CompanyTable } from "../company";
import { UserTable } from "../user";
import { PurchaseTable } from "./purchase.table";
import { PurchaseReturnItemTable } from "./purchaseReturnItem.table";

export const PurchaseReturnTable = sqliteTable(
  "purchase_returns",
  {
    id: db_id,
    companyId: text("company_id").notNull(),
    purchaseId: text("purchase_id").notNull(),
    totalAmount: db_money("total_amount").notNull(),
    reason: text("reason"),
    createdBy: text("created_by"),
    ...db_soft_delete,
    createdAt: db_created_at,
    updatedAt: db_updated_at,
  },
  (table) => [
    foreignKey({
      name: "purchaseReturn_company_fkey",
      columns: [table.companyId],
      foreignColumns: [CompanyTable.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "purchaseReturn_purchase_fkey",
      columns: [table.purchaseId],
      foreignColumns: [PurchaseTable.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "purchaseReturn_createdBy_fkey",
      columns: [table.createdBy],
      foreignColumns: [UserTable.id],
    }).onDelete("set null"),
    index("purchaseReturn_companyId_idx").on(table.companyId),
    index("purchaseReturn_purchaseId_idx").on(table.purchaseId),
    index("purchaseReturn_createdBy_idx").on(table.createdBy),
  ]
);

export const PurchaseReturnRelations = relations(
  PurchaseReturnTable,
  ({ one, many }) => ({
    company: one(CompanyTable, {
      fields: [PurchaseReturnTable.companyId],
      references: [CompanyTable.id],
      relationName: "PurchaseReturnToCompany",
    }),
    purchase: one(PurchaseTable, {
      fields: [PurchaseReturnTable.purchaseId],
      references: [PurchaseTable.id],
      relationName: "PurchaseReturnToPurchase",
    }),
    createdByUser: one(UserTable, {
      fields: [PurchaseReturnTable.createdBy],
      references: [UserTable.id],
      relationName: "PurchaseReturnToCreatedBy",
    }),
    items: many(PurchaseReturnItemTable, {
      relationName: "PurchaseReturnItemToPurchaseReturn",
    }),
  })
);

export const insertPurchaseReturnSchema = createInsertSchema(
  PurchaseReturnTable,
  {
    companyId: z.uuid(),
    purchaseId: z.uuid(),
    createdBy: z.uuid().nullish(),
  }
).omit({
  id: true,
  deletedAt: true,
  deletedBy: true,
  createdAt: true,
  updatedAt: true,
});
export const selectPurchaseReturnSchema = createSelectSchema(
  PurchaseReturnTable,
  {
    id: z.uuid(),
    companyId: z.uuid(),
    purchaseId: z.uuid(),
    createdBy: z.uuid().nullish(),
  }
);
export const updatePurchaseReturnSchema = createUpdateSchema(
  PurchaseReturnTable,
  {
    companyId: z.uuid().optional(),
    purchaseId: z.uuid().optional(),
    createdBy: z.uuid().nullish(),
  }
).omit({
  id: true,
  deletedAt: true,
  deletedBy: true,
  createdAt: true,
  updatedAt: true,
});

export type PurchaseReturnDataModel = typeof PurchaseReturnTable.$inferSelect;
export type InsertPurchaseReturn = z.infer<typeof insertPurchaseReturnSchema>;
export type SelectPurchaseReturn = z.infer<typeof selectPurchaseReturnSchema>;
export type UpdatePurchaseReturn = z.infer<typeof updatePurchaseReturnSchema>;
