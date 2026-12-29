import { describe, expect, it } from "vitest";

import { makeRobotsTxt } from "./robots";

describe("makeRobotsTxt", () => {
  it("renders one Disallow line per path", () => {
    const txt = makeRobotsTxt({
      rules: [{ disallow: ["/dashboard", "/api"] }],
    });

    expect(txt).toContain("User-agent: *");
    expect(txt).toContain("Disallow: /dashboard");
    expect(txt).toContain("Disallow: /api");
  });

  it("adds sitemap and host lines", () => {
    const txt = makeRobotsTxt({
      rules: [{ allow: "/" }],
      sitemap: "https://example.com/sitemap.xml",
      host: "example.com",
    });

    expect(txt).toContain("Sitemap: https://example.com/sitemap.xml");
    expect(txt).toContain("Host: example.com");
  });
});
