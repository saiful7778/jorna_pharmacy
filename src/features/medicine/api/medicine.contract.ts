import z from "zod";

import { getApiMessages } from "#/constant/apiMessage";
import { selectCompanySchema, selectMedicineSchema } from "#/db/schemas";
import { apiOutputSchema } from "#/lib/zod-schemas/apiOutputSchema";
import { paginateInputSchema } from "#/lib/zod-schemas/paginateInputSchema";
import { paginateOutputSchema } from "#/lib/zod-schemas/paginateOutputSchema";
import { baseContract } from "#/oRPC/orpc.contract-base";
import type { InferContractRouterType } from "#/types/orpc.types";

import { medicineCreateSchema, medicineUpdateSchema } from "../medicine.schema";

const medicineBaseContract = baseContract.errors({
  NOT_FOUND: {
    status: 404,
    message: getApiMessages().MEDICINE.NOT_FOUND,
  },
});

const tags = ["Medicine"] as const;

const medicineListItemSchema = selectMedicineSchema
  .omit({ createdAt: true, updatedAt: true })
  .extend({
    company: selectCompanySchema
      .pick({ id: true, name: true })
      .nullable()
      .describe("Supplying company of the medicine"),
    stock: z.number().describe("Sum of remaining quantity over every batch"),
    sellPerUnit: z
      .number()
      .nullable()
      .describe("Sell price of the oldest in-stock batch"),
    expiryDate: z
      .date()
      .nullable()
      .describe("Nearest expiry date among the in-stock batches"),
  });

const listMedicineContract = medicineBaseContract
  .route({
    method: "GET",
    path: "/medicines/list",
    description: "List medicines with stock, price, and expiry",
    tags,
  })
  .input(
    paginateInputSchema<typeof selectMedicineSchema>({
      searchFields: ["name", "genericName", "strength"],
      orderFields: [],
    }).extend({
      orderField: z.string().nullish(),
      expiryAlertOnly: z
        .boolean()
        .optional()
        .describe(
          "Only medicines whose nearest expiry is inside the alert window or already past"
        ),
      lowStockOnly: z
        .boolean()
        .optional()
        .describe("Only medicines whose stock is below the minimum"),
    })
  )
  .output(apiOutputSchema(paginateOutputSchema(medicineListItemSchema)));
export type ListMedicineContractType = InferContractRouterType<
  typeof listMedicineContract
>;

const listMedicineForSearchContract = medicineBaseContract
  .route({
    method: "GET",
    path: "/medicines/search",
    description: "List medicines for search",
    tags,
  })
  .input(
    paginateInputSchema<typeof selectMedicineSchema>({
      searchFields: ["name", "genericName", "strength"],
      orderFields: ["name"],
      filter: z.object({
        companyId: z.uuid().optional(),
      }),
    })
  )
  .output(
    apiOutputSchema(
      z.array(
        selectMedicineSchema
          .pick({
            id: true,
            name: true,
            genericName: true,
            strength: true,
            type: true,
            baseUnit: true,
          })
          .extend({
            sellPerUnit: z.number().nullable(),
            stock: z.number(),
          })
      )
    )
  );
export type ListMedicineForSearchContractType = InferContractRouterType<
  typeof listMedicineForSearchContract
>;

const medicineStatsContract = medicineBaseContract
  .route({
    method: "GET",
    path: "/medicines/stats",
    description: "Inventory counters for medicines",
    tags,
  })
  .output(
    apiOutputSchema(
      z.object({
        totalMedicines: z.number(),
        expiringSoonCount: z.number(),
        expiredCount: z.number(),
        lowStockCount: z.number(),
      })
    )
  );
export type MedicineStatsContractType = InferContractRouterType<
  typeof medicineStatsContract
>;

const createMedicineContract = medicineBaseContract
  .route({
    method: "POST",
    path: "/medicines/create",
    description: "Create a medicine",
    tags,
  })
  .input(medicineCreateSchema)
  .output(apiOutputSchema(selectMedicineSchema));
export type CreateMedicineContractType = InferContractRouterType<
  typeof createMedicineContract
>;

const updateMedicineContract = medicineBaseContract
  .route({
    method: "POST",
    path: "/medicines/update",
    description: "Update medicine catalog details",
    tags,
  })
  .input(medicineUpdateSchema)
  .output(apiOutputSchema(selectMedicineSchema));
export type UpdateMedicineContractType = InferContractRouterType<
  typeof updateMedicineContract
>;

export const medicineContract = {
  list: listMedicineContract,
  listForSearch: listMedicineForSearchContract,
  stats: medicineStatsContract,
  create: createMedicineContract,
  update: updateMedicineContract,
};
