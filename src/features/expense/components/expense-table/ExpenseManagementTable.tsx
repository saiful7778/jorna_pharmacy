import { useQuery } from "@tanstack/react-query";

import { DataTableEmpty } from "#/components/data-table/data-table-empty";
import { DataTableGlobalSearch } from "#/components/data-table/data-table-global-search";
import { DataTableSkeleton } from "#/components/data-table/data-table-skeleton";
import { DataTableToolbarSkeleton } from "#/components/data-table/data-table-toolbar-skeleton";
import { QueryStateBoundary } from "#/components/tanstack-query/query-state-boundary";
import { TimeRangeFilter } from "#/components/time-range-filter";
import type { ExpenseCategoryEnumType } from "#/db/schemas/enums/zod-db-enums";
import { usePermissionCheck } from "#/hooks/use-permission-check";
import { useSearchFilter } from "#/hooks/use-search-filter";
import { orpcTQClient } from "#/oRPC/orpc";
import { buildDateRangeFilter } from "#/utils/buildDateRangeFilter";
import { toBaseSearchFilters } from "#/utils/toBaseSearchFilters";

import { ExpenseCreateButton } from "../ExpenseCreateDialog";
import { ExpenseStats } from "../ExpenseStats";
import { ExpenseTable } from "./ExpenseTable";

const searchFields = ["note"];

export function ExpenseManagementTable() {
  const { filters, setFilters, setSearchFilter } = useSearchFilter(
    "/dashboard/_dashboardLayout/expenses/"
  );
  const isAllowCreate = usePermissionCheck([
    { level: "system", resource: "expense", action: "manage" },
    { level: "system", resource: "expense", action: "create" },
  ]);

  const createdAt = buildDateRangeFilter(filters.startTime, filters.endTime);

  const { data, isLoading, isError, error, refetch } = useQuery(
    orpcTQClient.expense.list.queryOptions({
      input: {
        page: filters.page,
        limit: filters.limit,
        search: filters.search,
        searchFields,
        order: filters.order,
        orderField: filters.orderField,
        filter: {
          category: filters.category,
          createdAt,
        },
      },
      select: (result) => result.data,
    })
  );

  return (
    <div className="space-y-3">
      <TimeRangeFilter
        rangeSearch={filters}
        setRangeSearch={({ range, startTime, endTime }) =>
          setFilters({
            range,
            startTime,
            endTime,
          })
        }
      />
      <ExpenseStats
        startTime={filters.startTime}
        endTime={filters.endTime}
        category={filters.category}
      />
      <DataTableGlobalSearch
        searchValue={filters.search}
        setSearchValue={setSearchFilter}
        refresh={refetch}
      >
        {isAllowCreate && <ExpenseCreateButton />}
      </DataTableGlobalSearch>
      <QueryStateBoundary
        isLoading={isLoading}
        isError={isError}
        error={error}
        data={data}
        isEmpty={() => false}
        loadingFallback={
          <DataTableSkeleton>
            <DataTableToolbarSkeleton />
          </DataTableSkeleton>
        }
        emptyFallback={<DataTableEmpty />}
      >
        {(expensesData) => (
          <ExpenseTable
            data={expensesData}
            filters={{
              page: filters.page,
              limit: filters.limit,
              search: filters.search,
              order: filters.order,
              orderField: filters.orderField,
              filter:
                filters.category && filters.category.length > 0
                  ? { category: filters.category }
                  : undefined,
            }}
            setFilters={(updatedFilters) => {
              const filterUpdate = updatedFilters.filter;
              const category = filterUpdate?.category as
                null | undefined | Array<ExpenseCategoryEnumType>;

              setFilters({
                ...toBaseSearchFilters(updatedFilters),
                ...(filterUpdate !== undefined && {
                  category: category ?? undefined,
                }),
              });
            }}
          />
        )}
      </QueryStateBoundary>
    </div>
  );
}
