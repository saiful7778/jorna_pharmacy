import { implement, ORPCError } from "@orpc/server";
import type { SQL } from "drizzle-orm";
import {
  and,
  asc,
  desc,
  eq,
  getTableColumns,
  gte,
  isNotNull,
  isNull,
  lte,
  sql,
} from "drizzle-orm";

import { getApiMessages } from "#/constant/apiMessage";
import { CustomerPaymentTable, CustomerTable, SaleTable } from "#/db/schemas";
import { buildPaginateOptions, buildPaginationMeta } from "#/db/utils";
import {
  authMiddleware,
  userPermissionMiddleware,
} from "#/oRPC/middleware/auth.middleware";
import { errorMiddleware } from "#/oRPC/middleware/error.middleware";
import type { ORPCContext } from "#/types/orpc.types";
import { apiResponse } from "#/utils/apiResponse";

import { customerContract } from "./customer.contract";

export const customerImpl = implement(customerContract)
  .$context<ORPCContext>()
  .use(authMiddleware)
  .use(errorMiddleware);

export const listCustomerProcedure = customerImpl.list
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "customer", action: "manage" },
      { level: "system", resource: "customer", action: "list" },
    ])
  )
  .handler(async ({ context, input }) => {
    const { where, page, offset, limit } = buildPaginateOptions(
      {
        name: CustomerTable.name,
        phone: CustomerTable.phone,
        address: CustomerTable.address,
        createdAt: CustomerTable.createdAt,
      },
      input
    );

    const salesByCustomer = context.db
      .select({
        customerId: SaleTable.customerId,
        totalSales: sql<number>`COALESCE(SUM(${SaleTable.totalAmount}), 0)`.as(
          "total_sales"
        ),
        lastPurchaseAt: sql<number | null>`MAX(${SaleTable.createdAt})`.as(
          "last_purchase_at"
        ),
      })
      .from(SaleTable)
      .where(and(isNotNull(SaleTable.customerId), isNull(SaleTable.deletedAt)))
      .groupBy(SaleTable.customerId)
      .as("sales_by_customer");

    const paymentsByCustomer = context.db
      .select({
        customerId: CustomerPaymentTable.customerId,
        totalPaid:
          sql<number>`COALESCE(SUM(${CustomerPaymentTable.amount}), 0)`.as(
            "total_paid"
          ),
      })
      .from(CustomerPaymentTable)
      .where(isNull(CustomerPaymentTable.deletedAt))
      .groupBy(CustomerPaymentTable.customerId)
      .as("payments_by_customer");

    const [totalCountResult, customers] = await Promise.all([
      context.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(CustomerTable)
        .where(and(isNull(CustomerTable.deletedAt), where)),
      context.db
        .select({
          ...getTableColumns(CustomerTable),
          dueAmount:
            sql<number>`COALESCE(${salesByCustomer.totalSales}, 0) - COALESCE(${paymentsByCustomer.totalPaid}, 0)`.as(
              "due_amount"
            ),
          lastPurchaseAt: salesByCustomer.lastPurchaseAt,
        })
        .from(CustomerTable)
        .leftJoin(
          salesByCustomer,
          eq(salesByCustomer.customerId, CustomerTable.id)
        )
        .leftJoin(
          paymentsByCustomer,
          eq(paymentsByCustomer.customerId, CustomerTable.id)
        )
        .where(and(isNull(CustomerTable.deletedAt), where))
        .offset(offset)
        .limit(limit)
        .orderBy(desc(CustomerTable.createdAt)),
    ]);

    const totalCount = Number(totalCountResult[0]?.count ?? 0);

    return apiResponse(getApiMessages().CUSTOMER.GET_ALL, {
      meta: buildPaginationMeta(totalCount, customers.length, page, limit),
      data: customers.map((customer) => ({
        ...customer,
        lastPurchaseAt:
          customer.lastPurchaseAt == null
            ? null
            : new Date(customer.lastPurchaseAt),
      })),
    });
  });

export const listCustomerForSearchProcedure = customerImpl.listForSearch
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "customer", action: "manage" },
      { level: "system", resource: "customer", action: "list" },
    ])
  )
  .handler(async ({ input, context }) => {
    const { where, limit } = buildPaginateOptions(
      {
        name: CustomerTable.name,
        phone: CustomerTable.phone,
        address: CustomerTable.address,
      },
      input
    );

    const customers = await context.db
      .select({
        id: CustomerTable.id,
        name: CustomerTable.name,
        phone: CustomerTable.phone,
        address: CustomerTable.address,
      })
      .from(CustomerTable)
      .where(
        and(
          eq(CustomerTable.isActive, true),
          isNull(CustomerTable.deletedAt),
          where
        )
      )
      .orderBy(asc(CustomerTable.name))
      .limit(limit);

    return apiResponse(getApiMessages().CUSTOMER.GET_ALL_FOR_SEARCH, customers);
  });

export const createCustomerProcedure = customerImpl.create
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "customer", action: "manage" },
      { level: "system", resource: "customer", action: "create" },
    ])
  )
  .handler(async ({ context, input }) => {
    const [customer] = await context.db
      .insert(CustomerTable)
      .values(input)
      .returning();

    if (!customer) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().CUSTOMER.NOT_CREATE,
      });
    }

    return apiResponse(getApiMessages().CUSTOMER.CREATE, customer);
  });

export const updateCustomerProcedure = customerImpl.update
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "customer", action: "manage" },
      { level: "system", resource: "customer", action: "update" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const { customerId, ...data } = input;

    const [existCustomer] = await context.db
      .select()
      .from(CustomerTable)
      .where(
        and(eq(CustomerTable.id, customerId), isNull(CustomerTable.deletedAt))
      )
      .limit(1);

    if (!existCustomer) {
      throw errors.NOT_FOUND();
    }

    if (Object.keys(data).length === 0) {
      return apiResponse(getApiMessages().CUSTOMER.UPDATE, existCustomer);
    }

    const [updatedCustomer] = await context.db
      .update(CustomerTable)
      .set(data)
      .where(eq(CustomerTable.id, customerId))
      .returning();

    if (!updatedCustomer) {
      throw new ORPCError("INTERNAL_SERVER_ERROR", {
        message: getApiMessages().CUSTOMER.NOT_UPDATE,
      });
    }

    return apiResponse(getApiMessages().CUSTOMER.UPDATE, updatedCustomer);
  });

export const customerDetailsProcedure = customerImpl.details
  .use(
    userPermissionMiddleware([
      { level: "system", resource: "customer", action: "manage" },
      { level: "system", resource: "customer", action: "read" },
    ])
  )
  .handler(async ({ context, input, errors }) => {
    const [customer] = await context.db
      .select()
      .from(CustomerTable)
      .where(
        and(
          eq(CustomerTable.id, input.customerId),
          isNull(CustomerTable.deletedAt)
        )
      )
      .limit(1);

    if (!customer) {
      throw errors.NOT_FOUND();
    }

    const { from, to } = input.createdAt ?? {};

    const lifetimeSaleWhere: Array<SQL> = [
      eq(SaleTable.customerId, input.customerId),
      isNull(SaleTable.deletedAt),
    ];
    const lifetimePaymentWhere: Array<SQL> = [
      eq(CustomerPaymentTable.customerId, input.customerId),
      isNull(CustomerPaymentTable.deletedAt),
    ];

    const saleWhere: Array<SQL> = [...lifetimeSaleWhere];
    const paymentWhere: Array<SQL> = [...lifetimePaymentWhere];

    if (from) {
      saleWhere.push(gte(SaleTable.createdAt, from));
      paymentWhere.push(gte(CustomerPaymentTable.createdAt, from));
    }

    if (to) {
      saleWhere.push(lte(SaleTable.createdAt, to));
      paymentWhere.push(lte(CustomerPaymentTable.createdAt, to));
    }

    const [
      saleTotals,
      paymentTotals,
      lifetimeSaleTotals,
      lifetimePaymentTotals,
    ] = await Promise.all([
      context.db
        .select({
          totalSales: sql<number>`COALESCE(SUM(${SaleTable.totalAmount}), 0)`,
          count: sql<number>`COUNT(*)`,
        })
        .from(SaleTable)
        .where(and(...saleWhere)),
      context.db
        .select({
          total: sql<number>`COALESCE(SUM(${CustomerPaymentTable.amount}), 0)`,
          count: sql<number>`COUNT(*)`,
        })
        .from(CustomerPaymentTable)
        .where(and(...paymentWhere)),
      // Lifetime sale totals double as the source of the "Last purchase"
      // card, so that record keeps its meaning while the summary is scoped.
      context.db
        .select({
          totalSales: sql<number>`COALESCE(SUM(${SaleTable.totalAmount}), 0)`,
          lastPurchaseAt: sql<number | null>`MAX(${SaleTable.createdAt})`,
        })
        .from(SaleTable)
        .where(and(...lifetimeSaleWhere)),
      context.db
        .select({
          total: sql<number>`COALESCE(SUM(${CustomerPaymentTable.amount}), 0)`,
        })
        .from(CustomerPaymentTable)
        .where(and(...lifetimePaymentWhere)),
    ]);

    const totalSales = Number(saleTotals[0]?.totalSales ?? 0);
    const totalPaid = Number(paymentTotals[0]?.total ?? 0);
    const lastPurchaseAt = lifetimeSaleTotals[0]?.lastPurchaseAt;

    const allTimeTotalSales = Number(lifetimeSaleTotals[0]?.totalSales ?? 0);
    const allTimeTotalPaid = Number(lifetimePaymentTotals[0]?.total ?? 0);

    const dueAmount = totalSales - totalPaid;

    return apiResponse(getApiMessages().CUSTOMER.GET_DETAILS, {
      ...customer,
      summary: {
        totalPaid,
        dueAmount,
        saleCount: Number(saleTotals[0]?.count ?? 0),
        paymentCount: Number(paymentTotals[0]?.count ?? 0),
        totalSales,
        lastPurchaseAt: lastPurchaseAt ? new Date(lastPurchaseAt) : undefined,
        allTime: {
          totalSales: allTimeTotalSales,
          totalPaid: allTimeTotalPaid,
          dueAmount: allTimeTotalSales - allTimeTotalPaid,
        },
      },
    });
  });
