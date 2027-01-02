import { describe, expect, it } from "vitest";
import z from "zod";

import { emptyStrNumToUndefined } from "./baseZodSchema";

const optionalNumber = emptyStrNumToUndefined(
  z.number().check(z.nonnegative()).optional()
);

describe("emptyStrNumToUndefined", () => {
  it.each(["", null, undefined])("treats %j as not provided", (value) => {
    expect(optionalNumber.parse(value)).toBeUndefined();
  });

  it("accepts non-negative numbers and numeric strings, including zero", () => {
    expect(optionalNumber.parse(12.5)).toBe(12.5);
    expect(optionalNumber.parse("12.5")).toBe(12.5);
    expect(optionalNumber.parse(0)).toBe(0);
  });

  it("rejects negative, non-numeric and boolean values", () => {
    expect(optionalNumber.safeParse(-1).success).toBe(false);
    expect(optionalNumber.safeParse("abc").success).toBe(false);
    expect(optionalNumber.safeParse(true).success).toBe(false);
  });
});
