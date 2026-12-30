import { useAtomSet } from "@effect-atom/atom-react";
import { useQuery } from "@tanstack/react-query";
import {
  CalendarDays,
  CalendarRange,
  Edit,
  HandCoins,
  MapPin,
  NotepadText,
  Phone,
  Receipt,
  ShoppingBag,
  Wallet,
} from "lucide-react";

import { FormatDateCell } from "#/components/FormatDateCell";
import { SummaryStat } from "#/components/SummaryStat";
import { QueryStateBoundary } from "#/components/tanstack-query/query-state-boundary";
import { Button } from "#/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#/components/ui/card";
import { Skeleton } from "#/components/ui/skeleton";
import { BALANCE_EPSILON } from "#/constant";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { orpcTQClient } from "#/oRPC/orpc";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";
import { formatCurrency } from "#/utils/formatCurrency";

import { openCustomerUpdateDialog } from "../CustomerUpdateDialog";

interface CustomerDetailsTabProps {
  customerId: string;
  startTime?: string | undefined;
  endTime?: string | undefined;
}

export function CustomerDetailsTab({
  customerId,
  startTime,
  endTime,
}: CustomerDetailsTabProps) {
  const setOpenUpdateDialog = useAtomSet(openCustomerUpdateDialog(customerId));
  const isAllowUpdate = usePermissionCheck([
    { level: "system", resource: "customer", action: "update" },
  ]);
  const hasTimeRange = Boolean(startTime && endTime);

  const { data, isLoading, isError, error } = useQuery(
    orpcTQClient.customer.details.queryOptions({
      input: {
        customerId,
        filter: {
          createdAt: buildDateRangeFilter(startTime, endTime),
        },
      },
      select: (result) => result.data,
    })
  );

  return (
    <div className="space-y-2">
      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        isEmpty={() => false}
        data={data}
        loadingFallback={<CustomerDetailsSkeleton />}
      >
        {({ summary, ...customer }) => {
          const hasDue = summary.allTime.dueAmount > BALANCE_EPSILON;
          const hasAdvance = summary.allTime.dueAmount < -BALANCE_EPSILON;

          const hasRangeDue = summary.dueAmount > BALANCE_EPSILON;
          const hasRangeAdvance = summary.dueAmount < -BALANCE_EPSILON;

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2 md:gap-4">
                <SummaryStat
                  label="Total sales"
                  value={formatCurrency(summary.totalSales)}
                  icon={<Receipt aria-hidden />}
                  color="info"
                  trend={`${summary.saleCount} ${summary.saleCount === 1 ? "sale" : "sales"}${hasTimeRange ? " in selected range" : ""}`}
                  trendDirection="neutral"
                />
                <SummaryStat
                  label="Total paid"
                  value={formatCurrency(summary.totalPaid)}
                  icon={<HandCoins aria-hidden />}
                  color="success"
                  trend={`${summary.paymentCount} ${summary.paymentCount === 1 ? "payment" : "payments"}${hasTimeRange ? " in selected range" : ""}`}
                  trendDirection="neutral"
                />
                <SummaryStat
                  label={hasAdvance ? "Advance balance" : "Due amount"}
                  value={formatCurrency(Math.abs(summary.allTime.dueAmount))}
                  icon={<Wallet aria-hidden />}
                  color={hasDue ? "error" : "success"}
                  trend={
                    hasDue
                      ? "Outstanding from customer, all time"
                      : hasAdvance
                        ? "Customer has advance, all time"
                        : "Fully settled all time"
                  }
                  trendDirection={hasDue ? "down" : "neutral"}
                />
                {hasTimeRange && (
                  <SummaryStat
                    label={hasRangeAdvance ? "Range advance" : "Range due"}
                    value={formatCurrency(Math.abs(summary.dueAmount))}
                    icon={<CalendarRange aria-hidden />}
                    color={hasRangeDue ? "error" : "success"}
                    trend={
                      hasRangeDue
                        ? "Outstanding in selected range"
                        : hasRangeAdvance
                          ? "Advance in selected range"
                          : "Fully settled in selected range"
                    }
                    trendDirection={hasRangeDue ? "down" : "neutral"}
                  />
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>Contact & location</CardTitle>
                    <CardDescription>Customer contact info</CardDescription>
                    <CardAction>
                      {isAllowUpdate && (
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => setOpenUpdateDialog(true)}
                        >
                          <Edit />
                        </Button>
                      )}
                    </CardAction>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-6 sm:grid-cols-2">
                      <DetailsItem
                        icon={<Phone aria-hidden className="size-4" />}
                        title="Phone"
                      >
                        {customer.phone ? (
                          <span className="tabular-nums">{customer.phone}</span>
                        ) : (
                          <EmptyValue />
                        )}
                      </DetailsItem>
                      <DetailsItem
                        icon={<MapPin aria-hidden className="size-4" />}
                        title="Address"
                      >
                        {customer.address ? customer.address : <EmptyValue />}
                      </DetailsItem>
                      <DetailsItem
                        icon={<NotepadText aria-hidden className="size-4" />}
                        title="Note"
                      >
                        {customer.note ? customer.note : <EmptyValue />}
                      </DetailsItem>
                    </dl>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Record</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <dl className="grid gap-6">
                      <DetailsItem
                        icon={<ShoppingBag aria-hidden className="size-4" />}
                        title="Last purchase"
                      >
                        {summary.lastPurchaseAt ? (
                          <FormatDateCell
                            format="dd MMM, yyyy hh:mm aa"
                            value={summary.lastPurchaseAt}
                          />
                        ) : (
                          <EmptyValue />
                        )}
                      </DetailsItem>
                      <DetailsItem
                        icon={<CalendarDays aria-hidden className="size-4" />}
                        title="Created at"
                      >
                        <FormatDateCell
                          format="dd MMM, yyyy hh:mm aa"
                          value={customer.createdAt}
                        />
                      </DetailsItem>
                      <DetailsItem
                        icon={<CalendarDays aria-hidden className="size-4" />}
                        title="Last updated"
                      >
                        <FormatDateCell
                          format="dd MMM, yyyy hh:mm aa"
                          value={customer.updatedAt}
                        />
                      </DetailsItem>
                    </dl>
                  </CardContent>
                </Card>
              </div>
            </div>
          );
        }}
      </QueryStateBoundary>
    </div>
  );
}

function DetailsItem({
  icon,
  title,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1">
      <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        {icon}
        <span>{title}</span>
      </dt>
      <dd className="text-sm break-words">{children}</dd>
    </div>
  );
}

function EmptyValue() {
  return <span className="text-muted-foreground">Not provided</span>;
}

export function CustomerDetailsSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-28 w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Skeleton className="h-40 w-full lg:col-span-2" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-28 w-full lg:col-span-3" />
      </div>
    </div>
  );
}
