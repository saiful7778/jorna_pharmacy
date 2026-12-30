import { useQuery } from "@tanstack/react-query";

import { DataTableEmpty } from "#/components/data-table/data-table-empty";
import { DataTableGlobalSearch } from "#/components/data-table/data-table-global-search";
import { DataTableSkeleton } from "#/components/data-table/data-table-skeleton";
import { DataTableToolbarSkeleton } from "#/components/data-table/data-table-toolbar-skeleton";
import { QueryStateBoundary } from "#/components/tanstack-query/query-state-boundary";
import type { ExpenseCategoryEnumType } from "#/db/schemas/enums/zod-db-enums";
import { useSearchFilter } from "#/hooks/use-search-filter";
import { orpcTQClient } from "#/oRPC/orpc";
import { toBaseSearchFilters } from "#/utils/toBaseSearchFilters";

import { ExpenseBinTable } from "./ExpenseBinTable";

const searchFields = ["note"];

export function ExpenseBinManagementTable() {
  const { filters, setFilters, setSearchFilter } = useSearchFilter(
    "/dashboard/_dashboardLayout/expenses/"
  );

  const { data, isLoading, isError, error, refetch } = useQuery(
    orpcTQClient.expense.listBin.queryOptions({
      input: {
        page: filters.page,
        limit: filters.limit,
        search: filters.search,
        searchFields,
        order: filters.order,
        orderField: filters.orderField,
        filter: {
          category: filters.category,
        },
      },
      select: (result) => result.data,
    })
  );

  return (
    <div className="space-y-3">
      <DataTableGlobalSearch
        searchValue={filters.search}
        setSearchValue={setSearchFilter}
        refresh={refetch}
      />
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
          <ExpenseBinTable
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
              const nextCategory = filterUpdate?.category as
                null | undefined | Array<ExpenseCategoryEnumType>;

              setFilters({
                ...toBaseSearchFilters(updatedFilters),
                ...(filterUpdate !== undefined && {
                  category: nextCategory ?? undefined,
                }),
              });
            }}
          />
        )}
      </QueryStateBoundary>
    </div>
  );
}
