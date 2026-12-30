import z from "zod";

import { getApiMessages } from "#/constant/apiMessage";
import {
  selectCustomerSchema,
  selectMedicineSchema,
  selectSaleItemSchema,
  selectSaleSchema,
} from "#/db/schemas";
import { apiOutputSchema } from "#/lib/zod-schemas/apiOutputSchema";
import { paginateInputSchema } from "#/lib/zod-schemas/paginateInputSchema";
import { paginateOutputSchema } from "#/lib/zod-schemas/paginateOutputSchema";
import { baseContract } from "#/oRPC/orpc.contract-base";
import type { InferContractRouterType } from "#/types/orpc.types";

import { saleCreateSchema } from "../sale.schema";
import { saleDeleteContract } from "./saleDelete.contract";

const saleBaseContract = baseContract.errors({
  NOT_FOUND: { status: 404, message: getApiMessages().SALE.NOT_FOUND },
});

const tags = ["Sale"] as const;

const listSaleInputSchema = z.object({
  invoiceNo: z.string(),
  customerName: z.string(),
  customerPhone: z.string(),
  createdAt: z.date(),
});

const listSaleContract = saleBaseContract
  .route({
    method: "GET",
    path: "/sales/list",
    description:
      "List sales with their customer, item count, totals, and outstanding due",
    tags,
  })
  .input(
    paginateInputSchema<typeof listSaleInputSchema>({
      searchFields: ["invoiceNo", "customerPhone", "customerName"],
      orderFields: ["createdAt"],
      filter: z.object({
        createdAt: z
          .object({
            from: z.coerce.date().describe("Created at from date").optional(),
            to: z.coerce.date().describe("Created at to date").optional(),
          })
          .optional(),
        customerId: z.uuid().optional(),
      }),
    }).extend({
      unpaidOnly: z.boolean().optional(),
    })
  )
  .output(
    apiOutputSchema(
      paginateOutputSchema(
        selectSaleSchema
          .pick({
            id: true,
            subtotalAmount: true,
            discountAmount: true,
            totalAmount: true,
            paidAmount: true,
            createdAt: true,
          })
          .extend({
            invoiceNo: z.string(),
            itemCount: z.number(),
            dueAmount: z
              .number()
              .describe("Total amount minus paid, never negative"),
            customer: selectCustomerSchema
              .pick({
                id: true,
                name: true,
                phone: true,
              })
              .nullable(),
          })
      )
    )
  );
export type ListSaleContractType = InferContractRouterType<
  typeof listSaleContract
>;

const saleStatsContract = saleBaseContract
  .route({
    method: "GET",
    path: "/sales/stats",
    description: "Get sale totals, revenue, collected amount, and due",
    tags,
  })
  .input(
    z.object({
      filter: z
        .object({
          createdAt: z
            .object({
              from: z.coerce.date().describe("Created at from date").optional(),
              to: z.coerce.date().describe("Created at to date").optional(),
            })
            .optional(),
        })
        .optional(),
    })
  )
  .output(
    apiOutputSchema(
      z.object({
        saleCount: z.number(),
        totalRevenue: z.number(),
        totalPaid: z.number(),
        dueAmount: z.number(),
      })
    )
  );
export type SaleStatsContractType = InferContractRouterType<
  typeof saleStatsContract
>;

const saleTrendContract = saleBaseContract
  .route({
    method: "GET",
    path: "/sales/trend",
    description: "Get sale revenue and collected amount per local day",
    tags,
  })
  .input(
    z.object({
      filter: z
        .object({
          createdAt: z
            .object({
              from: z.coerce.date().describe("Created at from date").optional(),
              to: z.coerce.date().describe("Created at to date").optional(),
            })
            .optional(),
        })
        .optional(),
      utcOffsetMinutes: z
        .number()
        .int()
        .min(-840)
        .max(840)
        .default(0)
        .describe(
          "Client UTC offset in minutes, used to group sales by local day"
        ),
    })
  )
  .output(
    apiOutputSchema(
      z.array(
        z.object({
          date: z.string().describe("Local day as YYYY-MM-DD"),
          saleCount: z.number(),
          revenue: z.number(),
          collected: z.number(),
        })
      )
    )
  );
export type SaleTrendContractType = InferContractRouterType<
  typeof saleTrendContract
>;

const saleCreateContract = saleBaseContract
  .route({
    method: "POST",
    path: "/sales/create",
    description: "Create new sale",
    tags,
  })
  .input(saleCreateSchema)
  .output(apiOutputSchema(selectSaleSchema));
export type SaleCreateContractType = InferContractRouterType<
  typeof saleCreateContract
>;

const saleDetailsContract = saleBaseContract
  .route({
    method: "GET",
    path: "/sales/details",
    description: "Get sale details with customer, items, and totals",
    tags,
  })
  .input(z.object({ saleId: z.uuid() }))
  .output(
    apiOutputSchema(
      selectSaleSchema
        .pick({
          id: true,
          subtotalAmount: true,
          discountAmount: true,
          totalAmount: true,
          paidAmount: true,
          createdAt: true,
          updatedAt: true,
        })
        .extend({
          invoiceNo: z.string(),
          dueAmount: z
            .number()
            .describe("Total amount minus paid, never negative"),
          customer: selectCustomerSchema
            .pick({
              id: true,
              name: true,
              phone: true,
              address: true,
            })
            .nullable(),
          items: z.array(
            selectSaleItemSchema
              .pick({
                id: true,
                qty: true,
                unitPrice: true,
                lineTotal: true,
              })
              .extend({
                medicine: selectMedicineSchema.pick({
                  id: true,
                  name: true,
                  genericName: true,
                  strength: true,
                  type: true,
                  baseUnit: true,
                }),
              })
          ),
        })
    )
  );
export type SaleDetailsContractType = InferContractRouterType<
  typeof saleDetailsContract
>;

export const saleContract = {
  list: listSaleContract,
  stats: saleStatsContract,
  trend: saleTrendContract,
  create: saleCreateContract,
  details: saleDetailsContract,
  ...saleDeleteContract,
};
