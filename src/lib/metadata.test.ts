import { describe, expect, it } from "vitest";

import { createMetadata } from "./metadata";
import { withoutTrailingSlash } from "./url";

const discovered = {
  icons: [],
  manifest: null,
  openGraphImage: null,
  twitterImage: null,
};

const { pageMetadata, globalMetadata } = createMetadata({
  discovered,
  defaults: {
    metadataBase: "https://example.com",
    title: { default: "Jorna Pharmacy", template: "%s – Jorna Pharmacy" },
  },
});

describe("createMetadata", () => {
  it("emits the canonical path as an absolute URL", () => {
    const head = pageMetadata({
      alternates: { canonical: "/sign-in" },
    });

    expect(head.links).toContainEqual({
      rel: "canonical",
      href: "https://example.com/sign-in",
    });
  });

  it("applies the title template to page titles", () => {
    const head = pageMetadata({ title: "Sign in" });

    expect(head.meta).toContainEqual({ title: "Sign in – Jorna Pharmacy" });
  });

  it("emits the default title globally", () => {
    const head = globalMetadata();

    expect(head.meta).toContainEqual({ title: "Jorna Pharmacy" });
  });
});

describe("withoutTrailingSlash", () => {
  it("strips a trailing slash from a path but not from the root", () => {
    expect(withoutTrailingSlash("/works/")).toBe("/works");
    expect(withoutTrailingSlash("/")).toBe("/");
    expect(withoutTrailingSlash("/works")).toBe("/works");
  });
});
