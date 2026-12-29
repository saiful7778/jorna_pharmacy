import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "#/components/dashboard-shell";
import {
  DashboardShellDescription,
  DashboardShellHeader,
  DashboardShellTitle,
} from "#/components/dashboard-shell/DashboardShellHeader";
import { privatePageMetadata } from "#/lib/build-metadata";

export const Route = createFileRoute("/dashboard/_dashboardLayout/")({
  head: () => privatePageMetadata({ title: "Dashboard" }),
  component: RouteComponent,
});

function RouteComponent() {
  const { user } = Route.useRouteContext();

  return (
    <DashboardShell
      header={
        <DashboardShellHeader>
          <DashboardShellTitle>{`Welcome back, ${user.name}`}</DashboardShellTitle>
          <DashboardShellDescription>
            Manage users, roles and permissions
          </DashboardShellDescription>
        </DashboardShellHeader>
      }
    ></DashboardShell>
  );
}
