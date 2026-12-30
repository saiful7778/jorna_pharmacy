import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type {
  assertPasswordPolicy as AssertPasswordPolicy,
  shouldEnforcePasswordPolicy as ShouldEnforcePasswordPolicy,
} from "./passwordPolicy";

describe("shouldEnforcePasswordPolicy", () => {
  let shouldEnforcePasswordPolicy: typeof ShouldEnforcePasswordPolicy;

  beforeEach(async () => {
    ({ shouldEnforcePasswordPolicy } = await import("./passwordPolicy"));
  });

  it("enforces the policy when a password is being set", () => {
    expect(shouldEnforcePasswordPolicy("/sign-up/email")).toBe(true);
    expect(shouldEnforcePasswordPolicy("/reset-password")).toBe(true);
    expect(shouldEnforcePasswordPolicy("/change-password")).toBe(true);
    expect(shouldEnforcePasswordPolicy("/set-password")).toBe(true);
  });

  it("does not enforce the policy when signing in", () => {
    expect(shouldEnforcePasswordPolicy("/sign-in/email")).toBe(false);
  });
});

describe("assertPasswordPolicy in production", () => {
  let assertPasswordPolicy: typeof AssertPasswordPolicy;

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv("VITE_ENVIRONMENT", "production");
    ({ assertPasswordPolicy } = await import("./passwordPolicy"));
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("accepts a password with upper, lower and numeric characters", () => {
    expect(() => assertPasswordPolicy("Passw0rd")).not.toThrow();
  });

  it("rejects a password without a numeric character", () => {
    expect(() => assertPasswordPolicy("Password")).toThrow(/number/);
  });

  it("rejects a password without an uppercase character", () => {
    expect(() => assertPasswordPolicy("passw0rd")).toThrow(/uppercase/);
  });
});

describe("assertPasswordPolicy outside production", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("allows a password without numeric or uppercase characters", async () => {
    vi.resetModules();
    vi.stubEnv("VITE_ENVIRONMENT", "test");
    const { assertPasswordPolicy } = await import("./passwordPolicy");

    expect(() => assertPasswordPolicy("Password")).not.toThrow();
  });
});
