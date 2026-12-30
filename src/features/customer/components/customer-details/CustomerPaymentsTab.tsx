import { useState } from "react";

import { useAtomSet } from "@effect-atom/atom-react";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";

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
import { DEFAULT_PAGE_INDEX, DEFAULT_PAGE_SIZE } from "#/constant";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { orpcTQClient } from "#/oRPC/orpc";
import type { FiltersType } from "#/types/data-table";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";

import { CustomerPaymentsTable } from "../customer-payments-table/CustomerPaymentsTable";
import {
  CustomerPaymentCreateDialog,
  openCustomerPaymentCreateDialog,
} from "../CustomerPaymentCreateDialog";

export function CustomerPaymentsTab({
  customerId,
  startTime,
  endTime,
}: {
  customerId: string;
  startTime?: string | undefined;
  endTime?: string | undefined;
}) {
  const [filters, setFilters] = useState<Omit<FiltersType, "search">>({
    page: DEFAULT_PAGE_INDEX,
    limit: DEFAULT_PAGE_SIZE,
  });
  const setOpenCustomerPaymentDialog = useAtomSet(
    openCustomerPaymentCreateDialog(customerId)
  );

  const isAllowCreatePayment = usePermissionCheck([
    {
      level: "system",
      resource: "customer_payment",
      action: "create",
    },
  ]);

  const { data, isLoading, isError, error } = useQuery(
    orpcTQClient.customer.payment.list.queryOptions({
      input: {
        page: filters.page ?? DEFAULT_PAGE_INDEX,
        limit: filters.limit ?? DEFAULT_PAGE_SIZE,
        filter: {
          customerId,
          createdAt: buildDateRangeFilter(startTime, endTime),
        },
      },
      select: (result) => result.data,
    })
  );

  return (
    <>
      <div className="space-y-2">
        <Card>
          <CardHeader>
            <CardTitle>Payments</CardTitle>
            <CardDescription>
              All payments received from this customer
            </CardDescription>
            {isAllowCreatePayment && (
              <CardAction>
                <Button
                  size="sm"
                  onClick={() => setOpenCustomerPaymentDialog(true)}
                >
                  <Plus />
                  New payment
                </Button>
              </CardAction>
            )}
          </CardHeader>
          <CardContent>
            <QueryStateBoundary
              isLoading={isLoading}
              isError={isError}
              error={error}
              data={data}
              isEmpty={() => false}
              loadingFallback={<HistorySkeleton />}
            >
              {(paymentsData) => (
                <CustomerPaymentsTable
                  data={paymentsData}
                  filters={filters}
                  setFilters={setFilters}
                />
              )}
            </QueryStateBoundary>
          </CardContent>
        </Card>
      </div>

      {isAllowCreatePayment && (
        <CustomerPaymentCreateDialog customerId={customerId} />
      )}
    </>
  );
}

function HistorySkeleton() {
  return (
    <div className="space-y-3" aria-busy="true">
      {Array.from({ length: 5 }).map((_, index) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <Skeleton key={index} className="h-10 w-full" />
      ))}
    </div>
  );
}
