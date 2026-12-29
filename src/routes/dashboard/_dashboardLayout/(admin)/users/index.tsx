import { createFileRoute } from "@tanstack/react-router";

import { DashboardShell } from "#/components/dashboard-shell";
import {
  DashboardShellDescription,
  DashboardShellHeader,
  DashboardShellTitle,
} from "#/components/dashboard-shell/DashboardShellHeader";
import {
  DashboardShellDescriptionSkeleton,
  DashboardShellTitleSkeleton,
} from "#/components/dashboard-shell/DashboardShellHeaderSkeleton";
import { DashboardShellSkeleton } from "#/components/dashboard-shell/DashboardShellSkeleton";
import { DataTableSkeleton } from "#/components/data-table/data-table-skeleton";
import { DataTableToolbarSkeleton } from "#/components/data-table/data-table-toolbar-skeleton";
import { requirePermissions } from "#/features/auth/auth.functions";
import { UserManagementTable } from "#/features/user/components/user-table/UserManagementTable";
import { UserStats } from "#/features/user/components/UserStats";
import { privatePageMetadata } from "#/lib/build-metadata";
import { querySearchSchema } from "#/lib/zod-schemas/querySearchSchema";
import { orpcTQClient } from "#/oRPC/orpc";

const searchFields = ["name", "email"];

export const Route = createFileRoute(
  "/dashboard/_dashboardLayout/(admin)/users/"
)({
  beforeLoad: ({ context }) => {
    requirePermissions(
      context.permissions,
      [
        { level: "system", resource: "user", action: "manage" },
        { level: "system", resource: "user", action: "list" },
      ],
      context.user.id
    );
  },
  validateSearch: querySearchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ context: { queryClient }, deps }) => {
    await queryClient.query(
      orpcTQClient.user.list.queryOptions({
        input: {
          page: deps.page,
          limit: deps.limit,
          search: deps.search,
          searchFields,
          order: deps.order,
          orderField: deps.orderField,
        },
      })
    );

    await queryClient.query(orpcTQClient.user.stats.queryOptions());
  },
  head: () => privatePageMetadata({ title: "Users" }),
  pendingComponent: LoadingComponent,
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <DashboardShell
      header={
        <DashboardShellHeader>
          <DashboardShellTitle>User Management</DashboardShellTitle>
          <DashboardShellDescription>
            Manage your users
          </DashboardShellDescription>
        </DashboardShellHeader>
      }
    >
      <UserStats />
      <UserManagementTable searchFields={searchFields} />
    </DashboardShell>
  );
}

function LoadingComponent() {
  return (
    <DashboardShellSkeleton
      header={
        <DashboardShellHeader>
          <DashboardShellTitleSkeleton />
          <DashboardShellDescriptionSkeleton />
        </DashboardShellHeader>
      }
    >
      <DataTableSkeleton>
        <DataTableToolbarSkeleton />
      </DataTableSkeleton>
    </DashboardShellSkeleton>
  );
}
