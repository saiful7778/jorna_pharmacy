import { describe, expect, it } from "vitest";

import { medicineCreateSchema, medicineUpdateSchema } from "./medicine.schema";

const valid = {
  name: "Napa",
  type: "tablet" as const,
  baseUnit: "strip",
};

describe("medicineCreateSchema", () => {
  it("accepts catalog details only", () => {
    const parsed = medicineCreateSchema.parse({
      ...valid,
      genericName: "Paracetamol",
      strength: "500mg",
      rackLocation: "A-1",
      minimumStock: 10,
    });

    expect(parsed).toMatchObject({
      name: "Napa",
      genericName: "Paracetamol",
      rackLocation: "A-1",
      minimumStock: 10,
    });
  });

  it("drops stock, price, and expiry sent by a client", () => {
    const parsed = medicineCreateSchema.parse({
      ...valid,
      stock: 999,
      sellPerUnit: 500,
      expiryDate: new Date(2030, 0, 1),
    });

    expect(parsed).not.toHaveProperty("stock");
    expect(parsed).not.toHaveProperty("sellPerUnit");
    expect(parsed).not.toHaveProperty("expiryDate");
  });

  it("treats an empty company as no company", () => {
    const parsed = medicineCreateSchema.parse({ ...valid, companyId: "" });

    expect(parsed.companyId).toBeUndefined();
  });

  it("rejects a missing name", () => {
    const result = medicineCreateSchema.safeParse({ ...valid, name: "" });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["name"]);
  });

  it("rejects a missing type or base unit", () => {
    const noType = medicineCreateSchema.safeParse({
      name: "Napa",
      baseUnit: "strip",
    });
    const noUnit = medicineCreateSchema.safeParse({
      name: "Napa",
      type: "tablet",
    });

    expect(noType.success).toBe(false);
    expect(noUnit.success).toBe(false);
  });

  it("rejects a negative minimum stock", () => {
    const result = medicineCreateSchema.safeParse({
      ...valid,
      minimumStock: -1,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["minimumStock"]);
  });
});

describe("medicineUpdateSchema", () => {
  it("allows a partial update of catalog details", () => {
    const parsed = medicineUpdateSchema.parse({
      medicineId: "22222222-2222-4222-8222-222222222222",
      minimumStock: 40,
      isActive: false,
    });

    expect(parsed).toMatchObject({ minimumStock: 40, isActive: false });
    expect(parsed.name).toBeUndefined();
  });

  it("requires a medicine id", () => {
    const result = medicineUpdateSchema.safeParse({ name: "Napa" });

    expect(result.success).toBe(false);
  });

  it("drops stock and price sent by a client", () => {
    const parsed = medicineUpdateSchema.parse({
      medicineId: "22222222-2222-4222-8222-222222222222",
      stock: 100,
      sellPerUnit: 20,
    });

    expect(parsed).not.toHaveProperty("stock");
    expect(parsed).not.toHaveProperty("sellPerUnit");
  });
});
