import { describe, expect, it } from "vitest";

import { isTurnstileEnabled } from "./turnstile";

describe("isTurnstileEnabled", () => {
  it("is disabled in development even when a site key exists", () => {
    expect(isTurnstileEnabled("site-key", "development")).toBe(false);
  });

  it("is enabled outside development when a site key exists", () => {
    expect(isTurnstileEnabled("site-key", "production")).toBe(true);
    expect(isTurnstileEnabled("", "production")).toBe(false);
  });
});
