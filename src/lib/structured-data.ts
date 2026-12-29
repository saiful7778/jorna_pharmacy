import type { JsonLd } from "./metadata";

const SCHEMA = "https://schema.org";

export interface CreateJsonLdOptions {
  siteUrl: string;
  /** Canonical path -> absolute URL for the current request's locale. Defaults to `new URL(path, siteUrl)`. */
  urlFor?: (pathname: string) => string;
  /**
   * Locale for `inLanguage`. Omit it to leave `inLanguage` out. Pass a getter
   * when the config outlives a request (module scope), or it freezes on the first call.
   */
  locale?: string | (() => string);
}

type Crumb = { pathname: string; name: string };

/**
 * Schema.org builders bound to one site. Builders share the site URL, the
 * person/website node ids and the locale, so callers only pass page data.
 */
export function createJsonLd({ siteUrl, urlFor, locale }: CreateJsonLdOptions) {
  const absolute =
    urlFor ?? ((pathname: string) => new URL(pathname, siteUrl).href);
  const lang = typeof locale === "function" ? locale : () => locale;
  const personId = `${siteUrl}/#person`;
  const websiteId = `${siteUrl}/#website`;

  const language = (): JsonLd => {
    const l = lang();
    return l ? { inLanguage: l } : {};
  };

  /** Node for a `@graph`, so it carries no `@context`. */
  const person = (data: JsonLd): JsonLd => ({
    "@type": "Person",
    "@id": personId,
    url: siteUrl,
    ...data,
  });

  /** Node for a `@graph`, so it carries no `@context`. */
  const website = (data: JsonLd): JsonLd => ({
    "@type": "WebSite",
    "@id": websiteId,
    url: siteUrl,
    publisher: { "@id": personId },
    ...data,
  });

  const graph = (...nodes: Array<JsonLd>): JsonLd => ({
    "@context": SCHEMA,
    "@graph": nodes,
  });

  function webPageJsonLD({
    pathname,
    name,
    description,
    type = "WebPage",
  }: {
    pathname: string;
    name: string;
    description: string;
    type?: "WebPage" | "ProfilePage" | "ContactPage" | "CollectionPage";
  }): JsonLd {
    const url = absolute(pathname);
    return {
      "@context": SCHEMA,
      "@type": type,
      "@id": `${url}#webpage`,
      url,
      name,
      description,
      ...language(),
      isPartOf: { "@id": websiteId },
      about: { "@id": personId },
      ...(type === "ProfilePage" ? { mainEntity: { "@id": personId } } : {}),
    };
  }

  const breadcrumbJsonLD = (trail: Array<Crumb>): JsonLd => ({
    "@context": SCHEMA,
    "@type": "BreadcrumbList",
    itemListElement: trail.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: absolute(crumb.pathname),
    })),
  });

  const faqJsonLD = (items: Array<{ q: string; a: string }>): JsonLd => ({
    "@context": SCHEMA,
    "@type": "FAQPage",
    mainEntity: items.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });

  function articleJsonLD({
    pathname,
    headline,
    description,
    keywords,
    datePublished,
    dateModified,
  }: {
    pathname: string;
    headline: string;
    description: string;
    keywords?: Array<string>;
    datePublished?: string;
    dateModified?: string;
  }): JsonLd {
    const url = absolute(pathname);
    return {
      "@context": SCHEMA,
      "@type": "TechArticle",
      "@id": `${url}#article`,
      headline,
      description,
      url,
      ...language(),
      author: { "@id": personId },
      publisher: { "@id": personId },
      mainEntityOfPage: { "@id": `${url}#webpage` },
      isPartOf: { "@id": websiteId },
      ...(keywords?.length ? { keywords } : {}),
      ...(datePublished ? { datePublished } : {}),
      ...(dateModified ? { dateModified } : {}),
    };
  }

  function creativeWorkJsonLD({
    pathname,
    name,
    description,
    keywords,
  }: {
    pathname: string;
    name: string;
    description: string;
    keywords?: Array<string>;
  }): JsonLd {
    const url = absolute(pathname);
    return {
      "@context": SCHEMA,
      "@type": "CreativeWork",
      "@id": `${url}#work`,
      name,
      description,
      url,
      ...language(),
      author: { "@id": personId },
      ...(keywords?.length ? { keywords } : {}),
    };
  }

  function serviceJsonLD({
    pathname,
    name,
    description,
    serviceType,
  }: {
    pathname: string;
    name: string;
    description: string;
    serviceType?: string;
  }): JsonLd {
    const url = absolute(pathname);
    return {
      "@context": SCHEMA,
      "@type": "Service",
      "@id": `${url}#service`,
      name,
      description,
      url,
      provider: { "@id": personId },
      areaServed: "Worldwide",
      ...(serviceType ? { serviceType } : {}),
    };
  }

  function itemListJsonLD({
    pathname,
    name,
    type,
    items,
  }: {
    pathname: string;
    name: string;
    type: string;
    items: Array<{ name: string; description: string; pathname: string }>;
  }): JsonLd {
    return {
      "@context": SCHEMA,
      "@type": "ItemList",
      "@id": `${absolute(pathname)}#items`,
      name,
      numberOfItems: items.length,
      itemListElement: items.map((it, i) => ({
        "@type": "ListItem",
        position: i + 1,
        item: {
          "@type": type,
          name: it.name,
          description: it.description,
          url: absolute(it.pathname),
        },
      })),
    };
  }

  return {
    person,
    website,
    graph,
    webPageJsonLD,
    breadcrumbJsonLD,
    faqJsonLD,
    articleJsonLD,
    creativeWorkJsonLD,
    serviceJsonLD,
    itemListJsonLD,
  };
}
