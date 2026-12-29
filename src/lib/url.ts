/** Trailing-slash URLs are 307'd by the router, so canonical/schema/sitemap URLs omit them. */
export const withoutTrailingSlash = (pathname: string) =>
  pathname.replace(/([^/])\/$/, "$1");
