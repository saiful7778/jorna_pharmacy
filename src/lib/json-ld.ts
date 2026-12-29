import { APP_DESCRIPTION, APP_NAME, DEVELOPER, OWNER } from "#/constant";

import { env } from "./env";
import { createJsonLd } from "./structured-data";

const siteUrl = env.VITE_SITE_URL;

const jsonLd = createJsonLd({
  siteUrl,
  locale: "en",
});

const { person, website, graph, breadcrumbJsonLD: breadcrumb } = jsonLd;

export const {
  webPageJsonLD,
  faqJsonLD,
  articleJsonLD,
  creativeWorkJsonLD,
  serviceJsonLD,
  itemListJsonLD,
} = jsonLd;

const developerId = `${siteUrl}/#developer`;

/** Organization owner + developer + WebSite nodes, emitted site-wide from the root route. */
export const profilePageJsonLD = () =>
  graph(
    person({
      name: OWNER.name,
      description: APP_DESCRIPTION,
      email: env.VITE_SUPPORT_MAIL,
    }),
    {
      "@type": "Person",
      "@id": developerId,
      name: DEVELOPER.name,
      email: DEVELOPER.email,
      url: DEVELOPER.website,
      sameAs: [DEVELOPER.website],
    },
    website({
      name: APP_NAME,
      description: APP_DESCRIPTION,
      inLanguage: "en",
      creator: { "@id": developerId },
    })
  );

/** Home > parent? > current. */
export const breadcrumbJsonLD = (
  pathname: string,
  name: string,
  parent?: { pathname: string; name: string }
) =>
  breadcrumb([
    { pathname: "/", name: APP_NAME },
    ...(parent ? [parent] : []),
    { pathname, name },
  ]);
