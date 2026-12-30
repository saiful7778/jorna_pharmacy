import { createFileRoute } from "@tanstack/react-router";
import { ReceiptText, Trash2 } from "lucide-react";
import z from "zod";

import { DashboardShell } from "#/components/dashboard-shell";
import {
  DashboardShellDescription,
  DashboardShellHeader,
  DashboardShellHeaderAction,
  DashboardShellTitle,
} from "#/components/dashboard-shell/DashboardShellHeader";
import {
  DashboardShellDescriptionSkeleton,
  DashboardShellTitleSkeleton,
} from "#/components/dashboard-shell/DashboardShellHeaderSkeleton";
import { DashboardShellSkeleton } from "#/components/dashboard-shell/DashboardShellSkeleton";
import { DataTableSkeleton } from "#/components/data-table/data-table-skeleton";
import { DataTableToolbarSkeleton } from "#/components/data-table/data-table-toolbar-skeleton";
import {
  TabNavigation,
  TabNavigationContent,
  TabNavigationList,
  TabNavigationTrigger,
} from "#/components/tab-navigation";
import { ExpenseCategoryEnumSchema } from "#/db/schemas/enums/zod-db-enums";
import { requirePermissions } from "#/features/auth/auth.functions";
import { ExpenseBinManagementTable } from "#/features/expense/components/expense-bin-table/ExpenseBinManagementTable";
import { ExpenseManagementTable } from "#/features/expense/components/expense-table/ExpenseManagementTable";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { privatePageMetadata } from "#/lib/build-metadata";
import {
  querySearchSchema,
  rangeFilterSchema,
} from "#/lib/zod-schemas/querySearchSchema";
import { orpcTQClient } from "#/oRPC/orpc";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";

const searchFields = ["note"];

export const Route = createFileRoute("/dashboard/_dashboardLayout/expenses/")({
  beforeLoad: ({ context }) => {
    requirePermissions(
      context.permissions,
      [
        { level: "system", resource: "expense", action: "manage" },
        { level: "system", resource: "expense", action: "list" },
      ],
      context.user.id
    );
  },
  validateSearch: querySearchSchema.extend(rangeFilterSchema.shape).extend({
    category: z.array(ExpenseCategoryEnumSchema).optional(),
    view: z.enum(["active", "bin"]).default("active"),
  }),
  loaderDeps: ({ search }) => search,
  head: () =>
    privatePageMetadata({
      title: "Expenses",
    }),
  loader: async ({ context: { queryClient }, deps }) => {
    await queryClient.query(
      orpcTQClient.expense.list.queryOptions({
        input: {
          page: deps.page,
          limit: deps.limit,
          search: deps.search,
          searchFields,
          order: deps.order,
          orderField: deps.orderField,
          filter: {
            category: deps.category,
            createdAt: buildDateRangeFilter(deps.startTime, deps.endTime),
          },
        },
      })
    );
  },
  pendingComponent: LoadingComponent,
  component: RouteComponent,
});

function RouteComponent() {
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "expense", action: "manage" },
    { level: "system", resource: "expense", action: "delete" },
  ]);

  return (
    <TabNavigation paramName="view" routeId={Route.id} defaultTab="active">
      <DashboardShell
        header={
          <DashboardShellHeader>
            <DashboardShellTitle>Expenses</DashboardShellTitle>
            <DashboardShellDescription>
              Track shop expenses such as bills, packing, snacks and more
            </DashboardShellDescription>
            <DashboardShellHeaderAction>
              <TabNavigationList>
                <TabNavigationTrigger value="active">
                  <ReceiptText />
                  Active
                </TabNavigationTrigger>
                {isAllowDelete && (
                  <TabNavigationTrigger value="bin">
                    <Trash2 />
                    Bin
                  </TabNavigationTrigger>
                )}
              </TabNavigationList>
            </DashboardShellHeaderAction>
          </DashboardShellHeader>
        }
      >
        <TabNavigationContent value="active">
          <ExpenseManagementTable />
        </TabNavigationContent>
        {isAllowDelete && (
          <TabNavigationContent value="bin">
            <ExpenseBinManagementTable />
          </TabNavigationContent>
        )}
      </DashboardShell>
    </TabNavigation>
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
