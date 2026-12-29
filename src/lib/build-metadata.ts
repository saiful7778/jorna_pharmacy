import * as discovered from "virtual:metadata";

import {
  APP_DESCRIPTION,
  APP_NAME,
  DEVELOPER,
  OWNER,
  THEME_COLOR_DARK,
  THEME_COLOR_LIGHT,
} from "#/constant";

import { env } from "./env";
import { profilePageJsonLD } from "./json-ld";
import { createMetadata } from "./metadata";
import type { Head, Metadata } from "./metadata";

export const { globalMetadata, pageMetadata, createPageMetadata } =
  createMetadata({
    discovered,
    defaults: () => ({
      metadataBase: env.VITE_SITE_URL,
      title: { default: APP_NAME, template: `%s – ${APP_NAME}` },
      description: APP_DESCRIPTION,
      themeColorDark: THEME_COLOR_DARK,
      themeColorLight: THEME_COLOR_LIGHT,
      applicationName: APP_NAME,
      openGraph: {
        type: "website",
        siteName: APP_NAME,
      },
      twitter: {
        card: "summary_large_image",
      },
      robots: {
        follow: true,
        index: true,
      },
      authors: [{ name: OWNER.name }, { name: DEVELOPER.name }],
      creator: DEVELOPER.name,
      manifest: discovered.manifest ?? "/site.webmanifest",
      jsonLd: profilePageJsonLD(),
    }),
  });

/** Private pages (auth, dashboard): never indexed, no canonical. */
export const privatePageMetadata = (config: Metadata, extra?: Partial<Head>) =>
  pageMetadata({ robots: { index: false, follow: false }, ...config }, extra);
