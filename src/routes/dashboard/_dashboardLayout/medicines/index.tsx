import { useAtomSet } from "@effect-atom/atom-react";
import { createFileRoute } from "@tanstack/react-router";
import { Plus } from "lucide-react";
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
import { Button } from "#/components/ui/button";
import { requirePermissions } from "#/features/auth/auth.functions";
import {
  MedicineCreateDialog,
  openMedicineCreateDialog,
} from "#/features/medicine/components/MedicineCreateDialog";
import { MedicineManagementTable } from "#/features/medicine/components/MedicineManagementTable";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { privatePageMetadata } from "#/lib/build-metadata";
import { querySearchSchema } from "#/lib/zod-schemas/querySearchSchema";
import { orpcTQClient } from "#/oRPC/orpc";

const searchFields = ["name", "genericName", "strength"];

export const Route = createFileRoute("/dashboard/_dashboardLayout/medicines/")({
  beforeLoad: ({ context }) => {
    requirePermissions(
      context.permissions,
      [
        { level: "system", resource: "medicine", action: "manage" },
        { level: "system", resource: "medicine", action: "list" },
      ],
      context.user.id
    );
  },
  validateSearch: querySearchSchema.extend({
    expiringSoonOnly: z.boolean().optional(),
    lowStockOnly: z.boolean().optional(),
  }),
  loaderDeps: ({ search }) => search,
  head: () =>
    privatePageMetadata({
      title: "Medicines",
    }),
  loader: async ({ context: { queryClient }, deps }) => {
    await queryClient.query(
      orpcTQClient.medicine.list.queryOptions({
        input: {
          page: deps.page,
          limit: deps.limit,
          search: deps.search,
          searchFields,
          order: deps.order,
          orderField: deps.orderField,
          expiryAlertOnly: deps.expiringSoonOnly ? true : undefined,
          lowStockOnly: deps.lowStockOnly,
        },
      })
    );
  },
  pendingComponent: LoadingComponent,
  component: RouteComponent,
});

function RouteComponent() {
  const setOpenMedicineCreateDialog = useAtomSet(openMedicineCreateDialog);
  const isAllowCreate = usePermissionCheck([
    { level: "system", resource: "medicine", action: "manage" },
    { level: "system", resource: "medicine", action: "create" },
  ]);

  return (
    <DashboardShell
      header={
        <DashboardShellHeader>
          <DashboardShellTitle>Medicine Management</DashboardShellTitle>
          <DashboardShellDescription>
            Track stock, price, and expiry of every medicine
          </DashboardShellDescription>
          <DashboardShellHeaderAction>
            {isAllowCreate && (
              <>
                <Button onClick={() => setOpenMedicineCreateDialog(true)}>
                  <Plus />
                  <span>Add medicine</span>
                </Button>
                <MedicineCreateDialog />
              </>
            )}
          </DashboardShellHeaderAction>
        </DashboardShellHeader>
      }
    >
      <MedicineManagementTable searchFields={searchFields} />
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
