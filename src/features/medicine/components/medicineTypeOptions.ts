import { MedicineTypeEnumSchema } from "#/db/schemas/enums/zod-db-enums";

export const medicineTypeOptions = MedicineTypeEnumSchema.options.map(
  (type) => ({
    value: type,
    label: type.charAt(0).toUpperCase() + type.slice(1),
  })
);
