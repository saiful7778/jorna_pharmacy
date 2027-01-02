import z from "zod";

import { MedicineTypeEnumSchema } from "#/db/schemas/enums/zod-db-enums";
import {
  emptyStrNumToUndefined,
  emptyStrSchema,
} from "#/lib/zod-schemas/baseZodSchema";

/**
 * The company picker clears to an empty string, which means "no company".
 */
const optionalCompanyId = z.preprocess(
  (value) => (value === "" ? undefined : value),
  z.uuid().optional()
);

/**
 * Catalog details of a medicine.
 *
 * Stock, price, and expiry are deliberately absent: they only ever come from
 * purchase batches and must not be edited directly.
 */
export const medicineCreateSchema = z.object({
  name: z
    .string()
    .min(1, "Medicine name is required")
    .max(150, "Name is too long"),
  genericName: emptyStrSchema.optional(),
  strength: emptyStrSchema.optional(),
  companyId: optionalCompanyId,
  type: MedicineTypeEnumSchema,
  baseUnit: z
    .string()
    .min(1, "Base unit is required")
    .max(50, "Base unit is too long"),
  rackLocation: emptyStrSchema.optional(),
  minimumStock: emptyStrNumToUndefined(
    z
      .number()
      .int("Minimum stock must be a whole number")
      .nonnegative("Minimum stock cannot be negative")
      .default(0)
  ),
});
export type MedicineCreateType = z.infer<typeof medicineCreateSchema>;
export type MedicineCreateInputType = z.input<typeof medicineCreateSchema>;

export const medicineUpdateSchema = medicineCreateSchema.partial().extend({
  medicineId: z.uuid(),
  isActive: z.boolean().optional(),
});
export type MedicineUpdateType = z.infer<typeof medicineUpdateSchema>;
export type MedicineUpdateInputType = z.input<typeof medicineUpdateSchema>;
