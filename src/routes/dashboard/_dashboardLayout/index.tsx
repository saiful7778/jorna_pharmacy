import { useAtomSet } from "@effect-atom/atom-react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Landmark, Plus, Receipt, ShoppingCart } from "lucide-react";

import { DashboardShell } from "#/components/dashboard-shell";
import {
  DashboardShellDescription,
  DashboardShellHeader,
  DashboardShellHeaderAction,
  DashboardShellTitle,
} from "#/components/dashboard-shell/DashboardShellHeader";
import { TimeRangeFilter } from "#/components/time-range-filter";
import { Button } from "#/components/ui/button";
import { DailySaleSummary } from "#/features/dashboard/components/DailySaleSummary";
import {
  PurchaseKpi,
  SalesKpis,
} from "#/features/dashboard/components/DashboardKpis";
import { PaymentsSummary } from "#/features/dashboard/components/PaymentsSummary";
import { SalesTrendChart } from "#/features/dashboard/components/SalesTrendChart";
import {
  openPurchaseCreateDialog,
  PurchaseCreateDialog,
} from "#/features/purchase/components/PurchaseCreateDialog";
import {
  openSaleCreateDialog,
  SaleCreateDialog,
} from "#/features/sale/components/SaleCreateDialog";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { useSearchFilter } from "#/hooks/use-search-filter";
import { privatePageMetadata } from "#/lib/build-metadata";
import { rangeFilterSchema } from "#/lib/zod-schemas/querySearchSchema";

export const Route = createFileRoute("/dashboard/_dashboardLayout/")({
  validateSearch: rangeFilterSchema,
  head: () => privatePageMetadata({ title: "Dashboard" }),
  component: RouteComponent,
});

function RouteComponent() {
  const { user } = Route.useRouteContext();
  const { range, startTime, endTime } = Route.useSearch();
  const { setFilters } = useSearchFilter("/dashboard/_dashboardLayout/");
  const canViewSales = usePermissionCheck([
    { level: "system", resource: "sale", action: "manage" },
    { level: "system", resource: "sale", action: "list" },
  ]);
  const canViewSaleClosings = usePermissionCheck([
    { level: "system", resource: "sale_closing", action: "manage" },
    { level: "system", resource: "sale_closing", action: "list" },
  ]);
  const canViewPurchases = usePermissionCheck([
    { level: "system", resource: "purchase", action: "manage" },
    { level: "system", resource: "purchase", action: "read" },
  ]);
  const canViewCustomerPayments = usePermissionCheck([
    { level: "system", resource: "customer_payment", action: "manage" },
    { level: "system", resource: "customer_payment", action: "read" },
  ]);
  const canViewCompanyPayments = usePermissionCheck([
    { level: "system", resource: "company_payment", action: "manage" },
    { level: "system", resource: "company_payment", action: "read" },
  ]);
  const setOpenSaleCreateDialog = useAtomSet(openSaleCreateDialog);
  const setOpenPurchaseCreateDialog = useAtomSet(openPurchaseCreateDialog);

  const canCreateSale = usePermissionCheck([
    { level: "system", resource: "sale", action: "manage" },
    { level: "system", resource: "sale", action: "create" },
  ]);
  const canCreatePurchase = usePermissionCheck([
    { level: "system", resource: "purchase", action: "manage" },
    { level: "system", resource: "purchase", action: "create" },
  ]);
  const canOpenSales = usePermissionCheck([
    { level: "system", resource: "sale", action: "manage" },
    { level: "system", resource: "sale", action: "list" },
  ]);
  const canOpenPurchases = usePermissionCheck([
    { level: "system", resource: "purchase", action: "manage" },
    { level: "system", resource: "purchase", action: "list" },
  ]);
  const canOpenSaleClosings = usePermissionCheck([
    { level: "system", resource: "sale_closing", action: "manage" },
    { level: "system", resource: "sale_closing", action: "list" },
  ]);

  const hasAnyFigure =
    canViewSales ||
    canViewSaleClosings ||
    canViewPurchases ||
    canViewCustomerPayments ||
    canViewCompanyPayments ||
    canCreateSale ||
    canCreatePurchase ||
    canOpenSales ||
    canOpenPurchases ||
    canOpenSaleClosings;

  return (
    <DashboardShell
      header={
        <DashboardShellHeader>
          <DashboardShellTitle>{`Welcome back, ${user.name}`}</DashboardShellTitle>
          <DashboardShellDescription>
            Manage users, roles and permissions
          </DashboardShellDescription>
          <DashboardShellHeaderAction>
            <TimeRangeFilter
              rangeSearch={{ range, startTime, endTime }}
              setRangeSearch={(updated) =>
                setFilters({
                  range: updated.range,
                  startTime: updated.startTime,
                  endTime: updated.endTime,
                })
              }
            />
          </DashboardShellHeaderAction>
        </DashboardShellHeader>
      }
      className="space-y-6"
    >
      {!hasAnyFigure && (
        <p className="text-sm text-muted-foreground">
          Your role does not have access to any dashboard figures yet.
        </p>
      )}

      {hasAnyFigure && (
        <div className="flex flex-wrap gap-2">
          {canCreateSale && (
            <>
              <Button onClick={() => setOpenSaleCreateDialog(true)}>
                <Plus aria-hidden />
                <span>New sale</span>
              </Button>
              <SaleCreateDialog />
            </>
          )}
          {canOpenSales && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/dashboard/sales" />}
            >
              <Receipt aria-hidden />
              <span>All sales</span>
            </Button>
          )}
          {canCreatePurchase && (
            <>
              <Button onClick={() => setOpenPurchaseCreateDialog(true)}>
                <ShoppingCart aria-hidden />
                <span>New Purchase</span>
              </Button>
              <PurchaseCreateDialog />
            </>
          )}
          {canOpenPurchases && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/dashboard/companies/purchases" />}
            >
              <Receipt aria-hidden />
              <span>All purchases</span>
            </Button>
          )}
          {canOpenSaleClosings && (
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/dashboard/sale-closings" />}
            >
              <Landmark aria-hidden />
              <span>Daily sale</span>
            </Button>
          )}
        </div>
      )}

      {(canViewSales || canViewPurchases) && (
        <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
          {canViewSales && (
            <SalesKpis startTime={startTime} endTime={endTime} />
          )}
          {canViewPurchases && (
            <PurchaseKpi startTime={startTime} endTime={endTime} />
          )}
        </div>
      )}

      {(canViewSales || canViewSaleClosings) && (
        <div className="grid gap-6 xl:grid-cols-3">
          {canViewSales && (
            <div className="xl:col-span-2">
              <SalesTrendChart startTime={startTime} endTime={endTime} />
            </div>
          )}
          {canViewSaleClosings && (
            <DailySaleSummary startTime={startTime} endTime={endTime} />
          )}
        </div>
      )}

      {(canViewCustomerPayments || canViewCompanyPayments) && (
        <PaymentsSummary
          startTime={startTime}
          endTime={endTime}
          showCustomers={canViewCustomerPayments}
          showCompanies={canViewCompanyPayments}
        />
      )}
    </DashboardShell>
  );
}
