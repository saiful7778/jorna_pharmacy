import { describe, expect, it } from "vitest";

import { saleCreateFormSchema, saleCreateSchema } from "./sale.schema";

const MEDICINE_ID = "22222222-2222-4222-8222-222222222222";

describe("sale schemas", () => {
  it("accepts fractional unit prices in the form schema", () => {
    const result = saleCreateFormSchema.safeParse({
      items: [
        {
          medicineId: MEDICINE_ID,
          medicineName: "Napa",
          price: 12.5,
          stock: 10,
          quantity: "1",
        },
      ],
      subtotalAmount: "12.5",
      totalAmount: "12.5",
      paidAmount: "12.5",
    });

    expect(result.success).toBe(true);
  });

  it("accepts a discount percent alongside the discount amount", () => {
    const result = saleCreateFormSchema.safeParse({
      items: [],
      subtotalAmount: "100",
      discountPercent: "10",
      discountAmount: "10",
      totalAmount: "90",
      paidAmount: "0",
    });

    expect(result.success).toBe(true);
  });

  it("accepts fractional totals in the create schema", () => {
    const result = saleCreateSchema.safeParse({
      items: [{ medicineId: MEDICINE_ID, quantity: 1 }],
      totalAmount: 12.5,
      paidAmount: 12.5,
    });

    expect(result.success).toBe(true);
  });
});
