import { relations } from "drizzle-orm";
import {
  foreignKey,
  index,
  real,
  sqliteTable,
  text,
  uniqueIndex,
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

import { CompanyPaymentTable, CompanyTable } from "../company";
import { UserTable } from "../user";
import { PurchaseItemTable } from "./purchaseItem.table";
import { PurchaseReturnTable } from "./purchaseReturn.table";

export const PurchaseTable = sqliteTable(
  "purchases",
  {
    id: db_id,
    companyId: text("company_id").notNull(),
    companyInvoiceNo: text("company_invoice_no"),
    subtotalAmount: db_money("subtotal_amount").notNull(),
    discountAmount: db_money("discount_amount").notNull().default(0),
    vatPercent: real("vat_percent"),
    vatAmount: db_money("vat_amount").notNull().default(0),
    totalAmount: db_money("total_amount").notNull(),
    paidAmount: db_money("paid_amount").notNull().default(0),
    note: text("note"),
    createdBy: text("created_by"),
    ...db_soft_delete,
    createdAt: db_created_at,
    updatedAt: db_updated_at,
  },
  (table) => [
    foreignKey({
      name: "purchase_company_fkey",
      columns: [table.companyId],
      foreignColumns: [CompanyTable.id],
    }).onDelete("restrict"),
    foreignKey({
      name: "purchase_createdBy_fkey",
      columns: [table.createdBy],
      foreignColumns: [UserTable.id],
    }).onDelete("set null"),
    uniqueIndex("purchase_companyInvoice_idx").on(
      table.companyId,
      table.companyInvoiceNo
    ),
    index("purchase_companyId_idx").on(table.companyId),
    index("purchase_createdAt_idx").on(table.createdAt),
  ]
);

export const PurchaseRelations = relations(PurchaseTable, ({ one, many }) => ({
  company: one(CompanyTable, {
    fields: [PurchaseTable.companyId],
    references: [CompanyTable.id],
    relationName: "PurchaseToCompany",
  }),
  items: many(PurchaseItemTable, { relationName: "PurchaseItemToPurchase" }),
  payments: many(CompanyPaymentTable, {
    relationName: "CompanyPaymentToPurchase",
  }),
  createdByUser: one(UserTable, {
    fields: [PurchaseTable.createdBy],
    references: [UserTable.id],
    relationName: "PurchaseToCreatedBy",
  }),
  returns: many(PurchaseReturnTable, {
    relationName: "PurchaseReturnToPurchase",
  }),
}));

export const insertPurchaseSchema = createInsertSchema(PurchaseTable, {
  companyId: z.uuid(),
  createdBy: z.uuid().nullish(),
}).omit({
  id: true,
  deletedAt: true,
  deletedBy: true,
  createdAt: true,
  updatedAt: true,
});
export const selectPurchaseSchema = createSelectSchema(PurchaseTable, {
  id: z.uuid(),
  companyId: z.uuid(),
  createdBy: z.uuid().nullish(),
});
export const updatePurchaseSchema = createUpdateSchema(PurchaseTable, {
  companyId: z.uuid().optional(),
  createdBy: z.uuid().nullish(),
}).omit({
  id: true,
  deletedAt: true,
  deletedBy: true,
  createdAt: true,
  updatedAt: true,
});

export type PurchaseDataModel = typeof PurchaseTable.$inferSelect;
export type InsertPurchase = z.infer<typeof insertPurchaseSchema>;
export type SelectPurchase = z.infer<typeof selectPurchaseSchema>;
export type UpdatePurchase = z.infer<typeof updatePurchaseSchema>;
