import { describe, expect, it } from "vitest";

import {
  purchaseCreateFormSchema,
  purchaseCreateSchema,
} from "./purchase.schema";

const COMPANY_ID = "55555555-5555-4555-8555-555555555555";
const MEDICINE_ID = "22222222-2222-4222-8222-222222222222";

const baseItem = {
  isNew: false,
  medicineId: MEDICINE_ID,
  medicineName: "Napa",
  qtyPurchased: 1,
  costPerUnit: 12.5,
  sellPerUnit: 15.5,
};

describe("purchase schemas", () => {
  it("accepts fractional unit prices in the form schema", () => {
    const result = purchaseCreateFormSchema.safeParse({
      companyId: COMPANY_ID,
      items: [
        {
          ...baseItem,
          qtyPurchased: "1",
          costPerUnit: "12.5",
          sellPerUnit: "15.5",
        },
      ],
      subtotalAmount: "12.5",
      totalAmount: "12.5",
      paidAmount: "0",
    });

    expect(result.success).toBe(true);
  });

  it("requires a company on the form schema", () => {
    const result = purchaseCreateFormSchema.safeParse({
      items: [baseItem],
      subtotalAmount: "12.5",
      totalAmount: "12.5",
      paidAmount: "0",
    });

    expect(result.success).toBe(false);
  });

  it("accepts fractional totals in the create schema", () => {
    const result = purchaseCreateSchema.safeParse({
      companyId: COMPANY_ID,
      items: [baseItem],
      totalAmount: 12.5,
      paidAmount: 0,
    });

    expect(result.success).toBe(true);
  });

  it("accepts a discount percent alongside the discount amount", () => {
    const result = purchaseCreateFormSchema.safeParse({
      companyId: COMPANY_ID,
      items: [],
      subtotalAmount: "100",
      discountPercent: "10",
      discountAmount: "10",
      totalAmount: "90",
      paidAmount: "0",
    });

    expect(result.success).toBe(true);
  });

  it("accepts optional VAT percent and amount on items and purchase", () => {
    const result = purchaseCreateFormSchema.safeParse({
      companyId: COMPANY_ID,
      items: [
        {
          ...baseItem,
          qtyPurchased: "1",
          costPerUnit: "12.5",
          sellPerUnit: "15.5",
          vatPercent: "10",
          vatAmount: "1.25",
        },
      ],
      subtotalAmount: "12.5",
      vatPercent: "10",
      vatAmount: "1.25",
      totalAmount: "13.75",
      paidAmount: "0",
    });

    expect(result.success).toBe(true);
    const createResult = purchaseCreateSchema.safeParse({
      companyId: COMPANY_ID,
      items: [{ ...baseItem, vatAmount: 1.25 }],
      vatAmount: 1.25,
      totalAmount: 13.75,
      paidAmount: 0,
    });
    expect(createResult.success).toBe(true);
  });
});
