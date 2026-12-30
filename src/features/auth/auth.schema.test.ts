import { describe, expect, it } from "vitest";

import { signInSchema } from "./auth.schema";

describe("signInSchema", () => {
  it("accepts legacy passwords that do not meet the current policy", () => {
    expect(
      signInSchema.safeParse({
        email: "user@mail.com",
        password: "legacy",
      }).success
    ).toBe(true);
  });

  it("accepts passwords longer than the sign-up limit", () => {
    expect(
      signInSchema.safeParse({
        email: "user@mail.com",
        password: "a".repeat(30),
      }).success
    ).toBe(true);
  });

  it("still requires a password", () => {
    expect(
      signInSchema.safeParse({ email: "user@mail.com", password: "" }).success
    ).toBe(false);
  });
});
