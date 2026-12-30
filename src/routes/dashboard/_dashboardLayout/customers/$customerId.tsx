import { useAtomSet } from "@effect-atom/atom-react";
import { createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  Banknote,
  BookAlert,
  CreditCard,
  Edit,
  Trash2,
} from "lucide-react";
import z from "zod";

import { DashboardShell } from "#/components/dashboard-shell";
import {
  DashboardShellHeader,
  DashboardShellHeaderAction,
  DashboardShellTitle,
} from "#/components/dashboard-shell/DashboardShellHeader";
import { DashboardShellSkeleton } from "#/components/dashboard-shell/DashboardShellSkeleton";
import { LinkButton } from "#/components/LinkButton";
import {
  TabNavigation,
  TabNavigationContent,
  TabNavigationList,
  TabNavigationTrigger,
} from "#/components/tab-navigation";
import { TimeRangeFilter } from "#/components/time-range-filter";
import { Badge } from "#/components/ui/badge";
import { Button } from "#/components/ui/button";
import { ButtonSkeleton } from "#/components/ui/button-skeleton";
import { requirePermissions } from "#/features/auth/auth.functions";
import {
  CustomerDetailsSkeleton,
  CustomerDetailsTab,
} from "#/features/customer/components/customer-details/CustomerDetailsTab";
import { CustomerPaymentsTab } from "#/features/customer/components/customer-details/CustomerPaymentsTab";
import { CustomerPurchasesTab } from "#/features/customer/components/customer-details/CustomerPurchasesTab";
import {
  CustomerDeleteDialog,
  openCustomerDeleteDialog,
} from "#/features/customer/components/CustomerDeleteDialog";
import {
  CustomerUpdateDialog,
  openCustomerUpdateDialog,
} from "#/features/customer/components/CustomerUpdateDialog";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { useSearchFilter } from "#/hooks/use-search-filter";
import { privatePageMetadata } from "#/lib/build-metadata";
import { rangeFilterSchema } from "#/lib/zod-schemas/querySearchSchema";
import { orpcTQClient } from "#/oRPC/orpc";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";

export const Route = createFileRoute(
  "/dashboard/_dashboardLayout/customers/$customerId"
)({
  beforeLoad: ({ context }) => {
    requirePermissions(
      context.permissions,
      [
        { level: "system", resource: "customer", action: "manage" },
        { level: "system", resource: "customer", action: "read" },
      ],
      context.user.id
    );
  },
  validateSearch: z
    .object({
      tab: z
        .enum(["details", "purchase", "payment"] as const)
        .optional()
        .default("details"),
    })
    .extend(rangeFilterSchema.shape),
  loaderDeps: ({ search }) => ({
    startTime: search.startTime,
    endTime: search.endTime,
  }),
  loader: async ({
    context: { queryClient },
    params: { customerId },
    deps: { startTime, endTime },
  }) => {
    return queryClient.query(
      orpcTQClient.customer.details.queryOptions({
        input: {
          customerId,
          filter: {
            createdAt: buildDateRangeFilter(startTime, endTime),
          },
        },
      })
    );
  },
  head: ({ loaderData }) =>
    privatePageMetadata({
      title: loaderData ? `"${loaderData.data.name}" customer` : "Customer",
    }),
  pendingComponent: LoadingComponent,
  component: RouteComponent,
});

function RouteComponent() {
  const { customerId } = Route.useParams();
  const { data } = Route.useLoaderData();
  const { range, startTime, endTime } = Route.useSearch();
  const { setFilters } = useSearchFilter(Route.id);
  const navigate = Route.useNavigate();
  const setOpenUpdateDialog = useAtomSet(openCustomerUpdateDialog(customerId));
  const setOpenDeleteDialog = useAtomSet(openCustomerDeleteDialog(customerId));
  const isAllowUpdate = usePermissionCheck([
    { level: "system", resource: "customer", action: "update" },
  ]);
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "customer", action: "delete" },
  ]);

  return (
    <DashboardShell
      header={
        <DashboardShellHeader>
          <LinkButton to="/dashboard/customers">
            <ArrowLeft />
            <span>Go Back</span>
          </LinkButton>
          <div className="flex flex-wrap items-center gap-3">
            <DashboardShellTitle>{data.name}</DashboardShellTitle>
            <Badge variant={data.isActive ? "default" : "secondary"}>
              {data.isActive ? "Active" : "Inactive"}
            </Badge>
          </div>
          <DashboardShellHeaderAction>
            <div className="flex flex-wrap items-center gap-2">
              <TimeRangeFilter
                rangeSearch={{ range, startTime, endTime }}
                setRangeSearch={(updatedRange) =>
                  setFilters({
                    range: updatedRange.range,
                    startTime: updatedRange.startTime,
                    endTime: updatedRange.endTime,
                  })
                }
              />
              {isAllowUpdate && (
                <Button
                  variant="outline"
                  onClick={() => setOpenUpdateDialog(true)}
                >
                  <Edit />
                  <span>Update</span>
                </Button>
              )}
              {isAllowDelete && (
                <Button
                  variant="destructive"
                  onClick={() => setOpenDeleteDialog(true)}
                >
                  <Trash2 />
                  <span>Delete</span>
                </Button>
              )}
            </div>
            {isAllowUpdate && (
              <CustomerUpdateDialog
                customerId={customerId}
                customerData={{
                  name: data.name,
                  isActive: data.isActive,
                  address: data.address,
                  note: data.note,
                  phone: data.phone,
                }}
              />
            )}
            {isAllowDelete && (
              <CustomerDeleteDialog
                customerId={customerId}
                onSuccess={() => navigate({ to: "/dashboard/customers" })}
              />
            )}
          </DashboardShellHeaderAction>
        </DashboardShellHeader>
      }
    >
      <TabNavigation defaultTab="details" routeId={Route.id}>
        <TabNavigationList variant="line">
          <TabNavigationTrigger value="details">
            <BookAlert />
            <span>Details</span>
          </TabNavigationTrigger>
          <TabNavigationTrigger value="purchase">
            <CreditCard />
            <span>Purchases</span>
          </TabNavigationTrigger>
          <TabNavigationTrigger value="payment">
            <Banknote />
            <span>Payments</span>
          </TabNavigationTrigger>
        </TabNavigationList>
        <TabNavigationContent value="details">
          <CustomerDetailsTab
            customerId={customerId}
            startTime={startTime}
            endTime={endTime}
          />
        </TabNavigationContent>
        <TabNavigationContent value="purchase">
          <CustomerPurchasesTab
            key={`${startTime}-${endTime}`}
            customerId={customerId}
            startTime={startTime}
            endTime={endTime}
          />
        </TabNavigationContent>
        <TabNavigationContent value="payment">
          <CustomerPaymentsTab
            key={`${startTime}-${endTime}`}
            customerId={customerId}
            startTime={startTime}
            endTime={endTime}
          />
        </TabNavigationContent>
      </TabNavigation>
    </DashboardShell>
  );
}

function LoadingComponent() {
  return (
    <DashboardShellSkeleton
      header={
        <DashboardShellHeader>
          <ButtonSkeleton />
        </DashboardShellHeader>
      }
    >
      <CustomerDetailsSkeleton />
    </DashboardShellSkeleton>
  );
}
