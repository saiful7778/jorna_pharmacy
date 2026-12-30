import { useAtomSet } from "@effect-atom/atom-react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { HandCoins, Plus, Receipt, Wallet } from "lucide-react";
import z from "zod";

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
import { DataTableEmpty } from "#/components/data-table/data-table-empty";
import { DataTableSkeleton } from "#/components/data-table/data-table-skeleton";
import { SummaryStat } from "#/components/SummaryStat";
import { QueryStateBoundary } from "#/components/tanstack-query/query-state-boundary";
import { TimeRangeFilter } from "#/components/time-range-filter";
import { Button } from "#/components/ui/button";
import { RefreshButton } from "#/components/ui/refresh-button";
import { Skeleton } from "#/components/ui/skeleton";
import { Spinner } from "#/components/ui/spinner";
import { BALANCE_EPSILON } from "#/constant";
import { requirePermissions } from "#/features/auth/auth.functions";
import {
  CompanyPaymentCreateDialog,
  openCompanyPaymentCreateDialog,
} from "#/features/company/components/CompanyPaymentCreateDialog";
import { CompanyPaymentsTable } from "#/features/company/components/CompanyPaymentsTable";
import { CompanySearchableInput } from "#/features/company/components/CompanySearchableInput";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { useSearchFilter } from "#/hooks/use-search-filter";
import { privatePageMetadata } from "#/lib/build-metadata";
import {
  querySearchSchema,
  rangeFilterSchema,
} from "#/lib/zod-schemas/querySearchSchema";
import { orpcTQClient } from "#/oRPC/orpc";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";
import { formatCurrency } from "#/utils/formatCurrency";

export const Route = createFileRoute(
  "/dashboard/_dashboardLayout/companies/payments"
)({
  beforeLoad: ({ context }) => {
    requirePermissions(
      context.permissions,
      [
        { level: "system", resource: "company_payment", action: "manage" },
        { level: "system", resource: "company_payment", action: "list" },
      ],
      context.user.id
    );
  },
  validateSearch: querySearchSchema.extend(rangeFilterSchema.shape).extend({
    companyId: z.uuid().optional(),
    companySearch: z.string().optional(),
  }),
  head: () =>
    privatePageMetadata({
      title: "Company Payments",
    }),
  pendingComponent: LoadingComponent,
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const { setFilters } = useSearchFilter(Route.id);

  return (
    <DashboardShell
      header={
        <DashboardShellHeader>
          <DashboardShellTitle>Company Payment Management</DashboardShellTitle>
          <DashboardShellDescription>
            Manage your company payments
          </DashboardShellDescription>
        </DashboardShellHeader>
      }
    >
      <div className="space-y-4">
        <CompanySearchableInput
          defaultOpen
          value={search.companySearch ?? ""}
          onChange={(value) =>
            setFilters(
              { companySearch: value, companyId: undefined, page: 1 },
              { replace: true }
            )
          }
          onReset={() =>
            setFilters({
              companyId: undefined,
              companySearch: undefined,
              page: 1,
            })
          }
          onOptionSelect={(companyData) =>
            setFilters({
              companyId: companyData.id,
              companySearch: companyData.name,
              page: 1,
            })
          }
        />
        <CompanyPaymentDetails />
      </div>
    </DashboardShell>
  );
}

function CompanyPaymentDetails() {
  const { filters, setFilters } = useSearchFilter(Route.id);
  const dialogKey = filters.companyId ?? "default";
  const setCompanyPaymentCreateDialog = useAtomSet(
    openCompanyPaymentCreateDialog(dialogKey)
  );
  const isAllowCreate = usePermissionCheck([
    {
      level: "system",
      resource: "company_payment",
      action: "create",
    },
  ]);

  const createdAt = buildDateRangeFilter(filters.startTime, filters.endTime);

  const paymentQuery = useQuery(
    orpcTQClient.company.payment.list.queryOptions({
      input: {
        page: filters.page,
        limit: filters.limit,
        filter: {
          companyId: filters.companyId,
          createdAt,
        },
      },
      select: (result) => result.data,
    })
  );

  const paymentStatsQuery = useQuery(
    orpcTQClient.company.payment.stats.queryOptions({
      input: {
        filter: {
          companyId: filters.companyId,
          createdAt,
        },
      },
      select: (result) => result.data,
    })
  );

  const handleRefresh = () => {
    paymentQuery.refetch();
    paymentStatsQuery.refetch();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <TimeRangeFilter
          rangeSearch={filters}
          setRangeSearch={(updatedRange) =>
            setFilters({
              range: updatedRange.range,
              startTime: updatedRange.startTime,
              endTime: updatedRange.endTime,
              page: 1,
            })
          }
        />
        <div className="ml-auto flex items-center gap-2">
          {isAllowCreate && (
            <>
              <Button onClick={() => setCompanyPaymentCreateDialog(true)}>
                <Plus />
                <span>Add Payment</span>
              </Button>
              <CompanyPaymentCreateDialog
                dialogKey={dialogKey}
                companyId={filters.companyId}
              />
            </>
          )}
          <RefreshButton isLoading={false} onButtonClick={handleRefresh} />
        </div>
      </div>
      <QueryStateBoundary
        isLoading={paymentStatsQuery.isLoading}
        isError={paymentStatsQuery.isError}
        error={paymentStatsQuery.error}
        data={paymentStatsQuery.data}
        isEmpty={() => false}
        loadingFallback={
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2 md:gap-4">
            {Array.from({ length: 3 }).map((_, idx) => (
              // eslint-disable-next-line @eslint-react/no-array-index-key
              <Skeleton key={idx} className="h-28 w-full" />
            ))}
          </div>
        }
      >
        {(stats) => {
          const hasDue = stats.dueAmount > BALANCE_EPSILON;
          const hasAdvance = stats.dueAmount < -BALANCE_EPSILON;

          return (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2 md:gap-4">
              <SummaryStat
                label="Total purchases"
                value={formatCurrency(stats.totalPurchases)}
                icon={<Receipt aria-hidden />}
                color="info"
                trend={`${stats.purchaseCount} ${stats.purchaseCount === 1 ? "purchase" : "purchases"} is selected range`}
                trendDirection="neutral"
              />
              <SummaryStat
                label="Total paid"
                value={formatCurrency(stats.totalPaid)}
                icon={<HandCoins aria-hidden />}
                color="success"
                trend={`${stats.paymentCount} ${stats.paymentCount === 1 ? "payment" : "payments"} is selected range`}
                trendDirection="neutral"
              />
              <SummaryStat
                label={hasAdvance ? "Advance balance" : "Due amount"}
                value={formatCurrency(Math.abs(stats.dueAmount))}
                icon={<Wallet aria-hidden />}
                color={hasDue ? "error" : "success"}
                trend={
                  hasDue
                    ? "Payment pending"
                    : hasAdvance
                      ? "Advance payment received"
                      : "Account settled"
                }
                trendDirection={hasDue ? "down" : "neutral"}
              />
            </div>
          );
        }}
      </QueryStateBoundary>
      <QueryStateBoundary
        isLoading={paymentQuery.isLoading}
        isError={paymentQuery.isError}
        error={paymentQuery.error}
        data={paymentQuery.data}
        isEmpty={() => false}
        loadingFallback={<DataTableSkeleton rows={3} />}
        emptyFallback={<DataTableEmpty />}
      >
        {(paymentsData) => (
          <CompanyPaymentsTable
            paymentsData={paymentsData}
            onPageChange={(page) => setFilters({ page })}
            showCompany
          />
        )}
      </QueryStateBoundary>
    </div>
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
      <div className="flex items-center justify-center p-2">
        <Spinner />
      </div>
    </DashboardShellSkeleton>
  );
}
