import { useQuery } from "@tanstack/react-query";
import { Receipt, Tag, Wallet } from "lucide-react";

import { SummaryStat } from "#/components/SummaryStat";
import { QueryStateBoundary } from "#/components/tanstack-query/query-state-boundary";
import { Skeleton } from "#/components/ui/skeleton";
import type { ExpenseCategoryEnumType } from "#/db/schemas/enums/zod-db-enums";
import { orpcTQClient } from "#/oRPC/orpc";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";
import { formatCurrency } from "#/utils/formatCurrency";

import { expenseCategoryLabels } from "../expense.schema";

interface ExpenseStatsProps {
  startTime?: string | null;
  endTime?: string | null;
  category?: Array<ExpenseCategoryEnumType>;
}

export function ExpenseStats({
  startTime,
  endTime,
  category,
}: ExpenseStatsProps) {
  const { data, isLoading, isError, error } = useQuery(
    orpcTQClient.expense.stats.queryOptions({
      input: {
        filter: {
          category,
          createdAt: buildDateRangeFilter(startTime, endTime),
        },
      },
      select: (result) => result.data,
    })
  );

  return (
    <QueryStateBoundary
      isLoading={isLoading}
      isError={isError}
      error={error}
      data={data}
      isEmpty={() => false}
      loadingFallback={
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
          {Array.from({ length: 3 }).map((_, index) => (
            // eslint-disable-next-line @eslint-react/no-array-index-key
            <Skeleton key={index} className="h-28 w-full" />
          ))}
        </div>
      }
    >
      {(stats) => {
        const topCategory = stats.byCategory[0];

        return (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
            <SummaryStat
              label="Total expenses"
              value={formatCurrency(stats.totalAmount)}
              icon={<Wallet aria-hidden />}
              color="error"
              trend="Expenses in selected range"
              trendDirection="neutral"
            />
            <SummaryStat
              label="Expense entries"
              value={String(stats.expenseCount)}
              icon={<Receipt aria-hidden />}
              color="info"
              trend={`${stats.expenseCount} ${stats.expenseCount === 1 ? "expense" : "expenses"} recorded`}
              trendDirection="neutral"
            />
            <SummaryStat
              label="Top category"
              value={
                topCategory ? expenseCategoryLabels[topCategory.category] : "—"
              }
              icon={<Tag aria-hidden />}
              color="info"
              trend={
                topCategory
                  ? `${formatCurrency(topCategory.amount)} across ${topCategory.count} ${topCategory.count === 1 ? "entry" : "entries"}`
                  : "No expenses in selected range"
              }
              trendDirection="neutral"
            />
          </div>
        );
      }}
    </QueryStateBoundary>
  );
}
