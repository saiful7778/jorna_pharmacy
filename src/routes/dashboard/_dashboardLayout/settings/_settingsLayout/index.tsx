import { createFileRoute, Navigate } from "@tanstack/react-router";

import { privatePageMetadata } from "#/lib/build-metadata";

export const Route = createFileRoute(
  "/dashboard/_dashboardLayout/settings/_settingsLayout/"
)({
  head: () => privatePageMetadata({ title: "Settings" }),
  component: RouteComponent,
});

function RouteComponent() {
  return <Navigate to="/dashboard/settings/profile" />;
}
