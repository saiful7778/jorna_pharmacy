import { describe, expect, it } from "vitest";

import { withSecurityHeaders } from "./security-headers";

describe("withSecurityHeaders", () => {
  it("adds security headers to a response with immutable headers", () => {
    const redirect = Response.redirect("https://example.com/next");

    const result = withSecurityHeaders(redirect);

    expect(result.status).toBe(302);
    expect(result.headers.get("Location")).toBe("https://example.com/next");
    expect(result.headers.get("X-Frame-Options")).toBe("DENY");
  });
});
