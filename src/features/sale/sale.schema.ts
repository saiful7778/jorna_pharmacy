import z from "zod";

import { emptyStrSchema } from "#/lib/zod-schemas/baseZodSchema";

export const saleMedicineFormItem = z.object({
  medicineId: z.uuid(),
  medicineName: z.string(),
  price: z.number(),
  stock: z.number(),
  quantity: z.preprocess(
    (v) => (v === "" || v === null || v === undefined ? undefined : v),
    z.coerce.number().check(z.int(), z.positive())
  ),
});

export const saleCreateFormSchema = z
  .object({
    isNewCustomer: z.boolean().default(false),
    customerId: z.uuid().optional(),
    customerName: emptyStrSchema.optional(),
    customerPhone: emptyStrSchema.optional(),
    customerAddress: emptyStrSchema.optional(),
    items: z.array(saleMedicineFormItem),
    subtotalAmount: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().check(z.nonnegative()).optional()
    ),
    discountAmount: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().check(z.nonnegative()).optional()
    ),
    totalAmount: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().check(z.nonnegative())
    ),
    paidAmount: z.preprocess(
      (v) => (v === "" || v === null || v === undefined ? undefined : v),
      z.coerce.number().check(z.nonnegative())
    ),
  })
  .superRefine((data, ctx) => {
    const discountAmount = data.discountAmount;
    const totalAmount = data.totalAmount;
    const paidAmount = data.paidAmount;
    const itemsSubtotalAmount = data.items.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );
    const subtotalAmount =
      data.items.length > 0
        ? itemsSubtotalAmount
        : (data.subtotalAmount ?? totalAmount);

    if (discountAmount && discountAmount > subtotalAmount) {
      ctx.addIssue({
        code: "custom",
        path: ["discountAmount"],
        message: "Discount cannot exceed subtotal amount",
      });
    }

    if (paidAmount > totalAmount) {
      ctx.addIssue({
        code: "custom",
        path: ["paidAmount"],
        message: "Paid amount cannot exceed the payable amount",
      });
    }
  });

export type SaleCreateFormType = z.infer<typeof saleCreateFormSchema>;
export type SaleCreateFormInputType = z.input<typeof saleCreateFormSchema>;

export const saleMedicineItem = z.object({
  medicineId: z.uuid(),
  quantity: z.number().check(z.int(), z.positive()),
});

export const saleCreateSchema = z
  .object({
    customerId: z.uuid().optional(),
    customerName: z.string().max(100, "Customer name is too long").optional(),
    customerPhone: z.string().optional(),
    customerAddress: z.string().optional(),
    items: z.array(saleMedicineItem),
    subtotalAmount: z.number().check(z.nonnegative()).optional(),
    totalAmount: z.number().check(z.positive()),
    discountAmount: z.number().check(z.nonnegative()).optional().default(0),
    paidAmount: z.number().check(z.nonnegative()).optional().default(0),
  })
  .superRefine((data, ctx) => {
    const totalAmount = data.totalAmount;
    const paidAmount = data.paidAmount;

    if (paidAmount > totalAmount) {
      ctx.addIssue({
        code: "custom",
        path: ["paidAmount"],
        message: "Paid amount cannot exceed the payable amount",
      });
    }
  });

export type SaleCreateType = z.infer<typeof saleCreateSchema>;
export type SaleCreateInputType = z.input<typeof saleCreateSchema>;
