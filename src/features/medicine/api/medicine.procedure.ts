import { implement, ORPCError } from "@orpc/server";
import { and, asc, desc, eq, gt, isNull, lte, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

import { getApiMessages } from "#/constant/apiMessage";
import {
  CompanyTable,
  MedicineTable,
  PurchaseItemTable,
  PurchaseTable,
} from "#/db/schemas";
import type { InsertMedicine } from "#/db/schemas";
import { buildPaginateOptions, buildPaginationMeta } from "#/db/utils";
import {
  authMiddleware,
  userPermissionMiddleware,
} from "#/oRPC/middleware/auth.middleware";
import { errorMiddleware } from "#/oRPC/middleware/error.middleware";
import type { ORPCContext } from "#/types/orpc.types";
import { apiResponse } from "#/utils/apiResponse";

import { getExpiryAlertThreshold } from "../medicine.expiry";
import { medicineContract } from "./medicine.contract";

export const medicineImpl = implement(medicineContract)
  .$context<ORPCContext>()
  .use(authMiddleware)
  .use(errorMiddleware);

const inStockBatches = and(
  gt(PurchaseItemTable.qtyRemaining, 0),
  isNull(PurchaseTable.deletedAt)
);

/**
 * Per-medicine batch totals: total remaining quantity and the nearest expiry.
 * Medicines without batches are missing from this set and default to 0 / null.
 */
const batchTotals = (db: ORPCContext["db"]) =>
  db
    .select({
      medicineId: PurchaseItemTable.medicineId,
      stock: sql<number>`sum(${PurchaseItemTable.qtyRemaining})`.as(
        "batch_stock"
      ),
      expiryDate: sql<number | null>`min(${PurchaseItemTable.expiryDate})`.as(
        "batch_expiry"
      ),
    })
    .from(PurchaseItemTable)
    .innerJoin(
      PurchaseTable,
      eq(PurchaseTable.id, PurchaseItemTable.purchaseId)
    )
    .where(inStockBatches)
    .groupBy(PurchaseItemTable.medicineId)
    .as("batch_totals");

/**
 * Sell price of the oldest in-stock batch, i.e. the batch a sale would use
 * first.
 */
const oldestBatch = (db: ORPCContext["db"]) =>
  db
    .select({
      medicineId: PurchaseItemTable.medicineId,
      sellPerUnit: PurchaseItemTable.sellPerUnit,
      rn: sql<number>`row_number() over (partition by ${PurchaseItemTable.medicineId} order by ${PurchaseItemTable.expiryDate} is null, ${PurchaseItemTable.expiryDate} asc, ${PurchaseItemTable.createdAt} asc, ${PurchaseItemTable.id} asc)`.as(
        "rn"
      ),
    })
    .from(PurchaseItemTable)
    .innerJoin(
      PurchaseTable,
      eq(PurchaseTable.id, PurchaseItemTable.purchaseId)
    )
    .where(inStockBatches)
    .as("oldest_batch");

/**
 * Sort clauses for the list. Names default to ascending; `stock` sorts on the
 * joined aggregate because it has no medicines column. An unknown field falls
 * back to the name so the order is always stable.
 */
function orderClauses(
  stockExpr: SQL,
  {
    orderField,
    order,
  }: { orderField?: string | null; order?: "asc" | "desc" | null }
): Array<SQL> {
  const direction = order ?? "asc";

  if (orderField === "stock") {
    return [
      direction === "asc" ? asc(stockExpr) : desc(stockExpr),
      asc(MedicineTable.name),
    ];
  }

  if (orderField === "minimumStock") {
    return [
      direction === "asc"
        ? asc(MedicineTable.minimumStock)
        : desc(MedicineTable.minimumStock),
      asc(MedicineTable.name),
    ];
  }

  if (orderField === "name") {
    return [
      direction === "asc" ? asc(MedicineTable.name) : desc(MedicineTable.name),
    ];
  }

  return [asc(MedicineTable.name)];
}

/**
 * A medicine counts as low on stock when it has reached its own minimum.
 * Medicines that never set a minimum (`minimum_stock = 0`) are never flagged.
 */
const lowStockCondition = (stockExpr: SQL) =>
  sql`${MedicineTable.minimumStock} > 0 and ${stockExpr} <= ${MedicineTable.minimumStock}`;

export const listMedicineProcedure = medicineImpl.list
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "medicine", action: "manage" },
      { level: "system", resource: "medicine", action: "list" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { expiryAlertOnly, lowStockOnly, ...paginateInput } = input;

    const { where, page, offset, limit } = buildPaginateOptions(
      {
        name: MedicineTable.name,
        genericName: MedicineTable.genericName,
        strength: MedicineTable.strength,
        minimumStock: MedicineTable.minimumStock,
      },
      paginateInput
    );

    const totals = batchTotals(context.db);
    const oldest = oldestBatch(context.db);
    const stockExpr = sql<number>`coalesce(${totals.stock}, 0)`;

    const conditions: Array<SQL> = [];

    if (where) {
      conditions.push(where);
    }

    if (lowStockOnly) {
      conditions.push(lowStockCondition(stockExpr));
    }

    if (expiryAlertOnly) {
      conditions.push(
        sql`${totals.expiryDate} is not null and ${totals.expiryDate} <= ${getExpiryAlertThreshold().getTime()}`
      );
    }

    const listWhere = conditions.length ? and(...conditions) : undefined;

    const [totalCountResult, medicines] = await Promise.all([
      context.db
        .select({ count: sql<number>`count(*)` })
        .from(MedicineTable)
        .leftJoin(totals, eq(totals.medicineId, MedicineTable.id))
        .where(listWhere),
      context.db
        .select({
          id: MedicineTable.id,
          name: MedicineTable.name,
          genericName: MedicineTable.genericName,
          strength: MedicineTable.strength,
          companyId: MedicineTable.companyId,
          type: MedicineTable.type,
          baseUnit: MedicineTable.baseUnit,
          rackLocation: MedicineTable.rackLocation,
          minimumStock: MedicineTable.minimumStock,
          isActive: MedicineTable.isActive,
          company: {
            id: CompanyTable.id,
            name: CompanyTable.name,
          },
          stock: stockExpr,
          sellPerUnit: oldest.sellPerUnit,
          expiryDate: totals.expiryDate,
        })
        .from(MedicineTable)
        .leftJoin(CompanyTable, eq(CompanyTable.id, MedicineTable.companyId))
        .leftJoin(totals, eq(totals.medicineId, MedicineTable.id))
        .leftJoin(
          oldest,
          and(eq(oldest.medicineId, MedicineTable.id), eq(oldest.rn, 1))
        )
        .where(listWhere)
        .orderBy(...orderClauses(stockExpr, paginateInput))
        .limit(limit)
        .offset(offset),
    ]);

    const totalCount = Number(totalCountResult[0]?.count ?? 0);

    return apiResponse(getApiMessages().MEDICINE.GET_ALL, {
      meta: buildPaginationMeta(totalCount, medicines.length, page, limit),
      data: medicines.map(({ company, expiryDate, ...medicine }) => ({
        ...medicine,
        stock: Number(medicine.stock),
        sellPerUnit:
          medicine.sellPerUnit === null ? null : Number(medicine.sellPerUnit),
        company: company?.id ? company : null,
        expiryDate: expiryDate ? new Date(expiryDate) : null,
      })),
    });
  });

export const medicineStatsProcedure = medicineImpl.stats
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "medicine", action: "manage" },
      { level: "system", resource: "medicine", action: "list" },
    ])
  )
  .handler(async ({ context }) => {
    const [totals, expiring, expired, lowStock] = await Promise.all([
      context.db.$count(MedicineTable),
      countMedicinesExpiringBetween(
        context,
        new Date(),
        getExpiryAlertThreshold()
      ),
      countMedicinesExpiringBetween(context, null, new Date()),
      countLowStockMedicines(context),
    ]);

    return apiResponse(getApiMessages().MEDICINE.GET_STATS, {
      totalMedicines: totals,
      expiringSoonCount: expiring,
      expiredCount: expired,
      lowStockCount: lowStock,
    });
  });

async function countMedicinesExpiringBetween(
  context: ORPCContext,
  from: Date | null,
  to: Date
) {
  const totals = batchTotals(context.db);

  const { count } = (
    await context.db
      .select({ count: sql<number>`count(*)` })
      .from(MedicineTable)
      .leftJoin(totals, eq(totals.medicineId, MedicineTable.id))
      .where(
        and(
          sql`${totals.expiryDate} is not null`,
          lte(totals.expiryDate, to.getTime()),
          from ? gt(totals.expiryDate, from.getTime()) : undefined
        )
      )
  )[0] ?? { count: 0 };

  return Number(count);
}

async function countLowStockMedicines(context: ORPCContext) {
  const totals = batchTotals(context.db);

  const { count } = (
    await context.db
      .select({ count: sql<number>`count(*)` })
      .from(MedicineTable)
      .leftJoin(totals, eq(totals.medicineId, MedicineTable.id))
      .where(lowStockCondition(sql`coalesce(${totals.stock}, 0)`))
  )[0] ?? { count: 0 };

  return Number(count);
}

export const createMedicineProcedure = medicineImpl.create
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "medicine", action: "manage" },
      { level: "system", resource: "medicine", action: "create" },
    ])
  )
  .handler(async ({ context, input }) => {
    const [newMedicine] = await context.db
      .insert(MedicineTable)
      .values(input satisfies InsertMedicine)
      .returning();

    if (!newMedicine) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().MEDICINE.NOT_CREATE,
      });
    }

    return apiResponse(getApiMessages().MEDICINE.CREATE, newMedicine);
  });

export const updateMedicineProcedure = medicineImpl.update
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "medicine", action: "manage" },
      { level: "system", resource: "medicine", action: "update" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const { medicineId, ...data } = input;

    const [existingMedicine] = await context.db
      .select()
      .from(MedicineTable)
      .where(eq(MedicineTable.id, medicineId))
      .limit(1);

    if (!existingMedicine) {
      throw errors.NOT_FOUND();
    }

    if (Object.keys(data).length === 0) {
      return apiResponse(getApiMessages().MEDICINE.UPDATE, existingMedicine);
    }

    const [updatedMedicine] = await context.db
      .update(MedicineTable)
      .set(data)
      .where(eq(MedicineTable.id, medicineId))
      .returning();

    if (!updatedMedicine) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().MEDICINE.NOT_UPDATE,
      });
    }

    return apiResponse(getApiMessages().MEDICINE.UPDATE, updatedMedicine);
  });

export const listMedicineForSearchProcedure = medicineImpl.listForSearch
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "purchase", action: "manage" },
      { level: "system", resource: "medicine", action: "list" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { where, limit } = buildPaginateOptions(
      {
        name: MedicineTable.name,
        genericName: MedicineTable.genericName,
        strength: MedicineTable.strength,
        companyId: MedicineTable.companyId,
      },
      input
    );

    const rankedBatches = context.db
      .select({
        medicineId: PurchaseItemTable.medicineId,
        sellPerUnit: PurchaseItemTable.sellPerUnit,
        rn: sql<number>`row_number() over (partition by ${PurchaseItemTable.medicineId} order by ${PurchaseItemTable.expiryDate} is null, ${PurchaseItemTable.expiryDate} asc,${PurchaseItemTable.createdAt} asc)`.as(
          "rn"
        ),
        totalRemaining:
          sql<number>`sum(${PurchaseItemTable.qtyRemaining}) over (partition by ${PurchaseItemTable.medicineId})`.as(
            "total_remaining"
          ),
      })
      .from(PurchaseItemTable)
      .innerJoin(
        PurchaseTable,
        eq(PurchaseTable.id, PurchaseItemTable.purchaseId)
      )
      .where(
        and(
          gt(PurchaseItemTable.qtyRemaining, 0),
          isNull(PurchaseTable.deletedAt)
        )
      )
      .as("ranked_batches");

    const medicines = await context.db
      .select({
        id: MedicineTable.id,
        name: MedicineTable.name,
        genericName: MedicineTable.genericName,
        strength: MedicineTable.strength,
        type: MedicineTable.type,
        baseUnit: MedicineTable.baseUnit,
        minimumStock: MedicineTable.minimumStock,
        sellPerUnit: rankedBatches.sellPerUnit,
        stock: sql<number>`coalesce(${rankedBatches.totalRemaining}, 0)`,
      })
      .from(MedicineTable)
      .leftJoin(
        rankedBatches,
        and(
          eq(rankedBatches.medicineId, MedicineTable.id),
          eq(rankedBatches.rn, 1)
        )
      )
      .where(and(eq(MedicineTable.isActive, true), where))
      .orderBy(asc(MedicineTable.name))
      .limit(limit);

    return apiResponse(getApiMessages().MEDICINE.GET_FOR_SEARCH, medicines);
  });
