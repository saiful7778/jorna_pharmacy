import { describe, expect, it } from "vitest";

import { createJsonLd } from "./structured-data";

const make = (locale: string | (() => string) | undefined) =>
  createJsonLd({ siteUrl: "https://example.com", locale });

describe("createJsonLd", () => {
  it("links a page to the site and person nodes", () => {
    const { webPageJsonLD } = make("ar");

    expect(
      webPageJsonLD({ pathname: "/about", name: "About", description: "d" })
    ).toMatchObject({
      "@id": "https://example.com/about#webpage",
      inLanguage: "ar",
      isPartOf: { "@id": "https://example.com/#website" },
      about: { "@id": "https://example.com/#person" },
    });
  });

  it("re-resolves a locale getter on every call", () => {
    let locale = "en";
    const { webPageJsonLD } = make(() => locale);
    const page = () =>
      webPageJsonLD({ pathname: "/", name: "Home", description: "d" });

    expect(page().inLanguage).toBe("en");
    locale = "ar";
    expect(page().inLanguage).toBe("ar");
  });

  it("marks the profile page as the person's main entity", () => {
    const { webPageJsonLD } = make(undefined);
    const page = webPageJsonLD({
      pathname: "/about",
      name: "About",
      description: "d",
      type: "ProfilePage",
    });

    expect(page.mainEntity).toEqual({ "@id": "https://example.com/#person" });
    expect(page.inLanguage).toBeUndefined();
  });

  it("numbers breadcrumb items in order", () => {
    const { breadcrumbJsonLD } = make("en");

    expect(
      breadcrumbJsonLD([
        { pathname: "/", name: "Home" },
        { pathname: "/about", name: "About" },
      ]).itemListElement
    ).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://example.com/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "About",
        item: "https://example.com/about",
      },
    ]);
  });
});
