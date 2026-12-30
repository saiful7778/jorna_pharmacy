import { implement, ORPCError } from "@orpc/server";
import {
  and,
  desc,
  eq,
  getTableColumns,
  gte,
  isNull,
  lt,
  sql,
} from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";

import { BALANCE_EPSILON } from "#/constant";
import { getApiMessages } from "#/constant/apiMessage";
import {
  CompanyPaymentTable,
  ExpenseTable,
  RoleTable,
  SaleClosingTable,
  SaleTable,
  UserRoleTable,
  UserTable,
} from "#/db/schemas";
import type { InsertSale, SaleClosingDataModel } from "#/db/schemas";
import { buildPaginateOptions, buildPaginationMeta } from "#/db/utils";
import {
  claimInvoiceStatement,
  releaseInvoice,
  reserveInvoice,
} from "#/features/sale/invoiceResolver";
import { userProfileColumns } from "#/features/user/user.api-schema";
import type { UserProfileType } from "#/features/user/user.api-schema";
import {
  authMiddleware,
  userPermissionMiddleware,
} from "#/oRPC/middleware/auth.middleware";
import { errorMiddleware } from "#/oRPC/middleware/error.middleware";
import type { ORPCContext } from "#/types/orpc.types";
import { apiResponse } from "#/utils/apiResponse";
import { getStartOfToday } from "#/utils/startOfToday";

import {
  calculateExpectedCash,
  calculateTotalRemaining,
} from "../saleClosing.calc";
import { saleClosingContract } from "./saleClosing.contract";

export const saleClosingImpl = implement(saleClosingContract)
  .$context<ORPCContext>()
  .use(authMiddleware)
  .use(errorMiddleware);

type SaleClosingWithUserType = SaleClosingDataModel & {
  closedByUser: UserProfileType | null;
};

async function getLastClosing(db: ORPCContext["db"]) {
  const [lastClosing] = await db
    .select()
    .from(SaleClosingTable)
    .orderBy(desc(SaleClosingTable.periodEnd))
    .limit(1);

  return lastClosing;
}

async function getPeriodActivity(
  db: ORPCContext["db"],
  { periodStart, periodEnd }: { periodStart: Date; periodEnd: Date }
) {
  const [sales] = await db
    .select({
      totalSales: sql<number>`COALESCE(SUM(${SaleTable.totalAmount}), 0)`,
      cashReceived: sql<number>`COALESCE(SUM(${SaleTable.paidAmount}), 0)`,
    })
    .from(SaleTable)
    .where(
      and(
        isNull(SaleTable.deletedAt),
        gte(SaleTable.createdAt, periodStart),
        lt(SaleTable.createdAt, periodEnd)
      )
    );

  const [companyPayments] = await db
    .select({
      companyPaid: sql<number>`COALESCE(SUM(${CompanyPaymentTable.amount}), 0)`,
    })
    .from(CompanyPaymentTable)
    .where(
      and(
        isNull(CompanyPaymentTable.deletedAt),
        gte(CompanyPaymentTable.createdAt, periodStart),
        lt(CompanyPaymentTable.createdAt, periodEnd)
      )
    );

  const [expenses] = await db
    .select({
      totalExpenses: sql<number>`COALESCE(SUM(${ExpenseTable.amount}), 0)`,
    })
    .from(ExpenseTable)
    .where(
      and(
        isNull(ExpenseTable.deletedAt),
        gte(ExpenseTable.createdAt, periodStart),
        lt(ExpenseTable.createdAt, periodEnd)
      )
    );

  return {
    totalSales: Number(sales?.totalSales ?? 0),
    cashReceived: Number(sales?.cashReceived ?? 0),
    companyPaid: Number(companyPayments?.companyPaid ?? 0),
    totalExpenses: Number(expenses?.totalExpenses ?? 0),
  };
}

function toSaleClosingResponse({
  closedByUser,
  ...closing
}: SaleClosingWithUserType) {
  return {
    ...closing,
    closedByUser: closedByUser
      ? {
          id: closedByUser.id,
          name: closedByUser.name,
          email: closedByUser.email,
          image: closedByUser.image,
          roles: closedByUser.roles,
        }
      : null,
    expectedCash: calculateExpectedCash(closing),
  };
}

export const listSaleClosingProcedure = saleClosingImpl.list
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "sale_closing", action: "manage" },
      { level: "system", resource: "sale_closing", action: "list" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { where, page, orderBy, offset, limit } = buildPaginateOptions(
      {
        periodEnd: SaleClosingTable.periodEnd,
        totalSales: SaleClosingTable.totalSales,
      },
      input
    );

    const [totalCountResult, closings] = await Promise.all([
      context.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(SaleClosingTable)
        .where(where),
      context.db
        .select({
          ...getTableColumns(SaleClosingTable),
          closedByUser: userProfileColumns,
        })
        .from(SaleClosingTable)
        .leftJoin(UserTable, eq(UserTable.id, SaleClosingTable.closedBy))
        .leftJoin(UserRoleTable, eq(UserRoleTable.userId, UserTable.id))
        .leftJoin(RoleTable, eq(RoleTable.id, UserRoleTable.roleId))
        .where(where)
        .orderBy(desc(SaleClosingTable.periodEnd), orderBy)
        .groupBy(SaleClosingTable.id, UserTable.id)
        .limit(limit)
        .offset(offset),
    ]);

    const totalCount = Number(totalCountResult[0]?.count ?? 0);

    return apiResponse(getApiMessages().SALE_CLOSING.GET_ALL, {
      meta: buildPaginationMeta(totalCount, closings.length, page, limit),
      data: closings.map(toSaleClosingResponse),
    });
  });

export const saleClosingPreviewProcedure = saleClosingImpl.preview
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "sale_closing", action: "manage" },
      { level: "system", resource: "sale_closing", action: "create" },
    ])
  )
  .handler(async ({ context }) => {
    const now = new Date();
    const lastClosing = await getLastClosing(context.db);
    const periodStart = lastClosing
      ? lastClosing.periodEnd
      : getStartOfToday(now, context.user.timezone);
    const activity = await getPeriodActivity(context.db, {
      periodStart,
      periodEnd: now,
    });

    return apiResponse(getApiMessages().SALE_CLOSING.GET_PREVIEW, {
      totalSales: activity.totalSales,
      companyPaid: activity.companyPaid,
      totalExpenses: activity.totalExpenses,
    });
  });

export const saleClosingStatsProcedure = saleClosingImpl.stats
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "sale_closing", action: "manage" },
      { level: "system", resource: "sale_closing", action: "list" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { where } = buildPaginateOptions(
      {
        periodEnd: SaleClosingTable.periodEnd,
      },
      input
    );

    // Mirrors calculateExpectedCash in saleClosing.calc.ts
    const expectedCashSql = sql`(COALESCE(${SaleClosingTable.openingCash}, 0) + ${SaleClosingTable.cashReceived} - ${SaleClosingTable.totalExpenses} - ${SaleClosingTable.totalSalary} - COALESCE(${SaleClosingTable.companyPaid}, 0))`;

    const [stats] = await context.db
      .select({
        closingCount: sql<number>`COUNT(*)`,
        uncountedCount: sql<number>`COALESCE(SUM(CASE WHEN ${SaleClosingTable.countedCash} IS NULL THEN 1 ELSE 0 END), 0)`,
        totalSales: sql<number>`COALESCE(SUM(${SaleClosingTable.totalSales}), 0)`,
        cashReceived: sql<number>`COALESCE(SUM(${SaleClosingTable.cashReceived}), 0)`,
        netVariance: sql<number>`COALESCE(SUM(CASE WHEN ${SaleClosingTable.countedCash} IS NOT NULL THEN ${SaleClosingTable.countedCash} - ${expectedCashSql} ELSE 0 END), 0)`,
      })
      .from(SaleClosingTable)
      .where(where);

    return apiResponse(getApiMessages().SALE_CLOSING.GET_STATS, {
      closingCount: Number(stats?.closingCount ?? 0),
      uncountedCount: Number(stats?.uncountedCount ?? 0),
      totalSales: Number(stats?.totalSales ?? 0),
      cashReceived: Number(stats?.cashReceived ?? 0),
      netVariance: Number(stats?.netVariance ?? 0),
    });
  });

export const saleClosingCreateProcedure = saleClosingImpl.create
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "sale_closing", action: "manage" },
      { level: "system", resource: "sale_closing", action: "create" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const now = new Date();
    const startOfToday = getStartOfToday(now, context.user.timezone);

    const [closedToday] = await context.db
      .select({ id: SaleClosingTable.id })
      .from(SaleClosingTable)
      .where(gte(SaleClosingTable.periodEnd, startOfToday))
      .limit(1);

    if (closedToday) {
      throw errors.ALREADY_CLOSED_TODAY();
    }

    // Each period starts where the previous closing ended, so no sales are skipped
    const lastClosing = await getLastClosing(context.db);
    const periodStart = lastClosing ? lastClosing.periodEnd : startOfToday;
    const openingCash = lastClosing
      ? (lastClosing.countedCash ?? calculateExpectedCash(lastClosing))
      : 0;
    const activity = await getPeriodActivity(context.db, {
      periodStart,
      periodEnd: now,
    });

    if (input.totalSales + BALANCE_EPSILON < activity.totalSales) {
      throw new ORPCError("BAD_REQUEST", {
        message: getApiMessages().SALE_CLOSING.LESS_THAN_RECORDED,
      });
    }

    const totalExpenses = input.totalExpenses ?? 0;

    if (totalExpenses + BALANCE_EPSILON < activity.totalExpenses) {
      throw errors.LESS_THAN_RECORDED_EXPENSES();
    }

    const extraAmount =
      Math.round((input.totalSales - activity.totalSales) * 100) / 100;
    const remainingAmount = extraAmount > BALANCE_EPSILON ? extraAmount : 0;
    const companyPaid = activity.companyPaid;
    const totalRemaining = calculateTotalRemaining({
      totalSales: input.totalSales,
      totalExpenses,
      totalSalary: input.totalSalary,
      companyPaid,
    });

    let reservedInvoiceId: string | undefined;
    const statements: [BatchItem<"sqlite">, ...Array<BatchItem<"sqlite">>] = [
      context.db
        .insert(SaleClosingTable)
        .values({
          periodStart,
          periodEnd: now,
          totalSales: input.totalSales,
          openingCash,
          cashReceived: activity.cashReceived + remainingAmount,
          totalExpenses,
          totalSalary: input.totalSalary,
          totalRemaining,
          countedCash: input.countedCash ?? null,
          companyPaid,
          closedBy: context.user.id,
          note: input.note?.trim() || null,
        })
        .returning(),
    ];

    if (remainingAmount > 0) {
      const invoice = await reserveInvoice(context.db, context.user.id);
      reservedInvoiceId = invoice.id;

      statements.push(
        context.db
          .insert(SaleTable)
          .values({
            id: crypto.randomUUID(),
            invoiceId: invoice.id,
            customerId: null,
            createdBy: context.user.id,
            subtotalAmount: remainingAmount,
            discountAmount: 0,
            totalAmount: remainingAmount,
            paidAmount: remainingAmount,
            // Just before periodEnd so the next closing does not count it again
            createdAt: new Date(now.getTime() - 1),
          } satisfies InsertSale & { id: string; createdAt: Date })
          .returning(),
        claimInvoiceStatement(context.db, invoice.id)
      );
    }

    let results: Array<unknown>;

    try {
      results = await context.db.batch(statements);
    } catch (error) {
      if (reservedInvoiceId) {
        await releaseInvoice(context.db, reservedInvoiceId).catch(
          () => undefined
        );
      }
      throw error;
    }

    const created = (
      results[0] as Array<SaleClosingDataModel> | undefined
    )?.[0];

    if (!created) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().SALE_CLOSING.NOT_CREATE,
      });
    }

    return apiResponse(getApiMessages().SALE_CLOSING.CREATE, created);
  });

export const saleClosingDetailsProcedure = saleClosingImpl.details
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "sale_closing", action: "manage" },
      { level: "system", resource: "sale_closing", action: "read" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const [closing] = await context.db
      .select({
        ...getTableColumns(SaleClosingTable),
        closedByUser: userProfileColumns,
      })
      .from(SaleClosingTable)
      .leftJoin(UserTable, eq(UserTable.id, SaleClosingTable.closedBy))
      .leftJoin(UserRoleTable, eq(UserRoleTable.userId, UserTable.id))
      .leftJoin(RoleTable, eq(RoleTable.id, UserRoleTable.roleId))
      .where(eq(SaleClosingTable.id, input.saleClosingId))
      .limit(1);

    if (!closing) {
      throw errors.NOT_FOUND();
    }

    return apiResponse(
      getApiMessages().SALE_CLOSING.GET_DETAILS,
      toSaleClosingResponse(closing)
    );
  });
