import { createFileRoute } from "@tanstack/react-router";

import { APP_DESCRIPTION, APP_NAME } from "#/constant";
import { pageMetadata } from "#/lib/build-metadata";
import { webPageJsonLD } from "#/lib/json-ld";

export const Route = createFileRoute("/_publicLayout/")({
  head: ({ match }) =>
    pageMetadata({
      title: { absolute: `${APP_NAME} – Pharmacy Management` },
      description: APP_DESCRIPTION,
      alternates: { canonical: match.pathname },
      jsonLd: webPageJsonLD({
        pathname: match.pathname,
        name: APP_NAME,
        description: APP_DESCRIPTION,
      }),
    }),
  component: Home,
});

function Home() {
  return <main id="main" className="relative isolate overflow-hidden"></main>;
}
