import z from "zod";

import { emptyStrNumToUndefined } from "#/lib/zod-schemas/baseZodSchema";

const requiredAmountSchema = (label: string) =>
  emptyStrNumToUndefined(
    z
      .number({ error: `${label} is required` })
      .nonnegative(`${label} cannot be negative`)
  );

const optionalAmountSchema = (label: string) =>
  emptyStrNumToUndefined(
    z
      .number({ error: `${label} must be a number` })
      .nonnegative(`${label} cannot be negative`)
      .optional()
  );

export const saleClosingCreateSchema = z
  .object({
    totalSales: requiredAmountSchema("Total sales"),
    totalSalary: requiredAmountSchema("Total salary"),
    totalExpenses: optionalAmountSchema("Total expenses"),
    countedCash: optionalAmountSchema("Counted cash"),
    note: z.string().max(500, "Note is too long").optional(),
  })
  .superRefine((data, ctx) => {
    if (data.totalSalary > data.totalSales) {
      ctx.addIssue({
        code: "custom",
        path: ["totalSalary"],
        message: "Total salary cannot exceed total sales",
      });
    }
  });

export type SaleClosingCreateType = z.infer<typeof saleClosingCreateSchema>;
export type SaleClosingCreateInputType = z.input<
  typeof saleClosingCreateSchema
>;
