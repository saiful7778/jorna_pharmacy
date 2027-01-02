import { implement, ORPCError } from "@orpc/server";
import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gt,
  inArray,
  isNull,
  sql,
} from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

import { getApiMessages } from "#/constant/apiMessage";
import {
  CompanyPaymentTable,
  CompanyTable,
  MedicineTable,
  PurchaseItemTable,
  PurchaseTable,
} from "#/db/schemas";
import type {
  InsertCompanyPayment,
  InsertMedicine,
  InsertPurchase,
  InsertPurchaseItem,
  PurchaseDataModel,
} from "#/db/schemas";
import { buildPaginateOptions, buildPaginationMeta } from "#/db/utils";
import { chunkByParams } from "#/db/utils/chunk-by-params";
import { medicineTypeToBaseUnit } from "#/features/medicine/medicine.constant";
import {
  authMiddleware,
  userPermissionMiddleware,
} from "#/oRPC/middleware/auth.middleware";
import { errorMiddleware } from "#/oRPC/middleware/error.middleware";
import type { ORPCContext } from "#/oRPC/orpc.types";
import { apiResponse } from "#/utils/apiResponse";

import { resolveCompany } from "../companyResolver";
import { purchaseContract } from "./purchase.contract";

export const purchaseImpl = implement(purchaseContract)
  .$context<ORPCContext>()
  .use(authMiddleware)
  .use(errorMiddleware);

export const listPurchaseProcedure = purchaseImpl.list
  .use(
    userPermissionMiddleware([
      {
        level: "system",
        resource: "purchase",
        action: "manage",
      },
      {
        level: "system",
        resource: "purchase",
        action: "list",
      },
    ])
  )
  .handler(async ({ context, input }) => {
    const { companyId, unpaidOnly, ...paginateInput } = input;

    const { where, page, orderBy, offset, limit } = buildPaginateOptions(
      {
        companyInvoiceNo: PurchaseTable.companyInvoiceNo,
        createdAt: PurchaseTable.createdAt,
      },
      paginateInput
    );

    const whereSql: Array<SQL> = [isNull(PurchaseTable.deletedAt)];

    if (companyId) {
      whereSql.push(eq(PurchaseTable.companyId, companyId));
    }

    if (unpaidOnly) {
      whereSql.push(gt(PurchaseTable.totalAmount, PurchaseTable.paidAmount));
    }

    if (where) {
      whereSql.push(where);
    }

    const purchaseWhere = and(...whereSql);

    const [totalCountResult, purchases] = await Promise.all([
      context.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(PurchaseTable)
        .where(purchaseWhere),
      context.db
        .select({
          id: PurchaseTable.id,
          companyInvoiceNo: PurchaseTable.companyInvoiceNo,
          note: PurchaseTable.note,
          subtotalAmount: PurchaseTable.subtotalAmount,
          discountAmount: PurchaseTable.discountAmount,
          vatPercent: PurchaseTable.vatPercent,
          vatAmount: PurchaseTable.vatAmount,
          totalAmount: PurchaseTable.totalAmount,
          paidAmount: PurchaseTable.paidAmount,
          dueAmount: sql<number>`MAX(${PurchaseTable.totalAmount} - ${PurchaseTable.paidAmount}, 0)`,
          createdAt: PurchaseTable.createdAt,
          updatedAt: PurchaseTable.updatedAt,
          company: CompanyTable,
        })
        .from(PurchaseTable)
        .innerJoin(CompanyTable, eq(CompanyTable.id, PurchaseTable.companyId))
        .where(purchaseWhere)
        .orderBy(desc(PurchaseTable.createdAt), orderBy)
        .limit(limit)
        .offset(offset),
    ]);

    const totalCount = Number(totalCountResult[0]?.count ?? 0);

    return apiResponse(getApiMessages().PURCHASE.GET_ALL, {
      meta: buildPaginationMeta(totalCount, purchases.length, page, limit),
      data: purchases,
    });
  });

export const purchaseStatsProcedure = purchaseImpl.stats
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "purchase", action: "manage" },
      { level: "system", resource: "purchase", action: "read" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { where } = buildPaginateOptions(
      {
        createdAt: PurchaseTable.createdAt,
      },
      input
    );

    const activeWhere = and(isNull(PurchaseTable.deletedAt), where);

    const [purchaseTotals, dueTotals] = await Promise.all([
      context.db
        .select({
          totalPurchases: sql<number>`COALESCE(SUM(${PurchaseTable.totalAmount}), 0)`,
          count: sql<number>`COUNT(*)`,
        })
        .from(PurchaseTable)
        .where(activeWhere),
      context.db
        .select({
          total: sql<number>`COALESCE(SUM(${PurchaseTable.totalAmount} - ${PurchaseTable.paidAmount}), 0)`,
        })
        .from(PurchaseTable)
        .where(activeWhere),
    ]);

    return apiResponse(getApiMessages().PURCHASE.GET_STATS, {
      totalPurchases: Number(purchaseTotals[0]?.totalPurchases ?? 0),
      dueAmount: Number(dueTotals[0]?.total ?? 0),
      purchaseCount: Number(purchaseTotals[0]?.count ?? 0),
    });
  });

export const purchaseCreateProcedure = purchaseImpl.create
  .use(
    userPermissionMiddleware([
      {
        level: "system",
        resource: "purchase",
        action: "manage",
      },
      {
        level: "system",
        resource: "purchase",
        action: "create",
      },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    let companyId: string;

    const resolvedCompanyData = await resolveCompany(context.db, {
      id: input.companyId,
      name: input.companyName,
      address: input.companyAddress,
      phone: input.companyPhone,
    });

    if (resolvedCompanyData.success) {
      companyId = resolvedCompanyData.id;
    } else {
      throw errors.BAD_REQUEST();
    }

    const purchaseId = crypto.randomUUID();
    const roundMoney = (value: number) => Math.round(value * 100) / 100;
    const itemsWithVat = input.items.map((item) => {
      const lineTotal = item.qtyPurchased * item.costPerUnit;
      const vatAmount = roundMoney(
        item.vatAmount ?? (lineTotal * (item.vatPercent ?? 0)) / 100
      );
      const vatPercent =
        item.vatPercent ??
        (lineTotal > 0 ? roundMoney((vatAmount / lineTotal) * 100) : 0);
      return { item, lineTotal, vatAmount, vatPercent };
    });
    const subtotalAmount =
      itemsWithVat.length > 0
        ? roundMoney(
            itemsWithVat.reduce((sum, item) => sum + item.lineTotal, 0)
          )
        : roundMoney(input.subtotalAmount ?? input.totalAmount);

    const discountAmount = input.discountAmount;

    if (discountAmount > subtotalAmount) {
      throw errors.BAD_REQUEST();
    }

    const itemVatTotal = roundMoney(
      itemsWithVat.reduce((sum, item) => sum + item.vatAmount, 0)
    );
    const vatAmount =
      input.vatAmount !== undefined
        ? roundMoney(input.vatAmount)
        : input.vatPercent !== undefined
          ? roundMoney((subtotalAmount * input.vatPercent) / 100)
          : itemVatTotal;
    const vatPercent =
      input.vatPercent ??
      (subtotalAmount > 0 ? roundMoney((vatAmount / subtotalAmount) * 100) : 0);

    const totalAmount = roundMoney(subtotalAmount - discountAmount + vatAmount);

    if (Math.abs(totalAmount - input.totalAmount) > 0.01) {
      throw errors.BAD_REQUEST();
    }

    const existingMedicineIds = [
      ...new Set(
        input.items.flatMap((item) =>
          !item.isNew && item.medicineId ? [item.medicineId] : []
        )
      ),
    ];

    if (existingMedicineIds.length > 0) {
      const existingMedicines = await context.db
        .select({ id: MedicineTable.id })
        .from(MedicineTable)
        .where(
          and(
            eq(MedicineTable.isActive, true),
            inArray(MedicineTable.id, existingMedicineIds)
          )
        );

      if (existingMedicines.length !== existingMedicineIds.length) {
        throw errors.BAD_REQUEST();
      }
    }

    const newMedicines: Array<InsertMedicine & { id: string }> = [];
    const purchaseItems: Array<InsertPurchaseItem> = [];

    for (const {
      item,
      vatAmount: itemVatAmount,
      vatPercent: itemVatPercent,
    } of itemsWithVat) {
      let medicineId = item.medicineId;

      if (item.isNew) {
        if (!item.medicineType || !item.baseUnit) {
          throw errors.BAD_REQUEST();
        }

        medicineId = crypto.randomUUID();
        const baseUnit = medicineTypeToBaseUnit[item.medicineType];
        newMedicines.push({
          id: medicineId,
          name: item.medicineName,
          genericName: item.genericName,
          strength: item.strength,
          companyId,
          type: item.medicineType,
          baseUnit: item.baseUnit ?? baseUnit,
        });
      }

      if (!medicineId) {
        throw errors.BAD_REQUEST();
      }

      purchaseItems.push({
        purchaseId,
        medicineId,
        qtyPurchased: item.qtyPurchased,
        qtyRemaining: item.qtyPurchased,
        costPerUnit: item.costPerUnit,
        sellPerUnit: item.sellPerUnit,
        vatPercent: itemVatPercent,
        vatAmount: itemVatAmount,
        expiryDate: item.expiryDate,
      });
    }

    const statements: [BatchItem<"sqlite">, ...Array<BatchItem<"sqlite">>] = [
      context.db
        .insert(PurchaseTable)
        .values({
          id: purchaseId,
          companyId,
          createdBy: context.user.id,
          subtotalAmount,
          discountAmount,
          vatPercent,
          vatAmount,
          totalAmount,
          paidAmount: input.paidAmount,
        } satisfies InsertPurchase & { id: string })
        .returning(),
    ];

    // Column counts are upper bounds on bound parameters per row (D1 limit).
    for (const rows of chunkByParams(newMedicines, 12)) {
      statements.push(context.db.insert(MedicineTable).values(rows));
    }

    for (const rows of chunkByParams(purchaseItems, 11)) {
      statements.push(context.db.insert(PurchaseItemTable).values(rows));
    }

    if (input.paidAmount > 0) {
      statements.push(
        context.db.insert(CompanyPaymentTable).values({
          companyId,
          amount: input.paidAmount,
          createdBy: context.user.id,
          purchaseId,
        } satisfies InsertCompanyPayment)
      );
    }

    const [purchaseResult] = await context.db.batch(statements);
    const newPurchase = (
      purchaseResult as Array<PurchaseDataModel> | undefined
    )?.[0];

    if (!newPurchase) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().PURCHASE.NOT_CREATE,
      });
    }

    return apiResponse(getApiMessages().PURCHASE.CREATE, newPurchase);
  });

export const purchaseDetailsProcedure = purchaseImpl.details
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "purchase", action: "manage" },
      { level: "system", resource: "purchase", action: "read" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const [[purchase], items] = await Promise.all([
      context.db
        .select({
          ...getTableColumns(PurchaseTable),
          company: CompanyTable,
        })
        .from(PurchaseTable)
        .innerJoin(CompanyTable, eq(CompanyTable.id, PurchaseTable.companyId))
        .where(
          and(
            eq(PurchaseTable.id, input.purchaseId),
            isNull(PurchaseTable.deletedAt)
          )
        )
        .limit(1),
      context.db
        .select({
          ...getTableColumns(PurchaseItemTable),
          medicine: {
            id: MedicineTable.id,
            name: MedicineTable.name,
            genericName: MedicineTable.genericName,
            strength: MedicineTable.strength,
            type: MedicineTable.type,
            baseUnit: MedicineTable.baseUnit,
          },
        })
        .from(PurchaseItemTable)
        .innerJoin(
          MedicineTable,
          eq(MedicineTable.id, PurchaseItemTable.medicineId)
        )
        .where(eq(PurchaseItemTable.purchaseId, input.purchaseId))
        .orderBy(asc(PurchaseItemTable.createdAt), asc(PurchaseItemTable.id)),
    ]);

    if (!purchase) {
      throw errors.NOT_FOUND();
    }

    return apiResponse(getApiMessages().PURCHASE.GET_DETAILS, {
      ...purchase,
      items,
    });
  });
