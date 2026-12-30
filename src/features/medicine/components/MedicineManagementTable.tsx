import { useQuery } from "@tanstack/react-query";
import { AlertTriangle } from "lucide-react";

import { DataTableEmpty } from "#/components/data-table/data-table-empty";
import { DataTableGlobalSearch } from "#/components/data-table/data-table-global-search";
import { DataTableSkeleton } from "#/components/data-table/data-table-skeleton";
import { DataTableToolbarSkeleton } from "#/components/data-table/data-table-toolbar-skeleton";
import { QueryStateBoundary } from "#/components/tanstack-query/query-state-boundary";
import { Toggle } from "#/components/ui/toggle";
import { useSearchFilter } from "#/hooks/use-search-filter";
import { orpcTQClient } from "#/oRPC/orpc";

import { MedicineTable } from "./medicine-table/MedicineTable";
import { MedicineExpiryAlert } from "./MedicineExpiryAlert";

export function MedicineManagementTable({
  searchFields,
}: {
  searchFields: Array<string>;
}) {
  const { filters, setFilters, setSearchFilter } = useSearchFilter(
    "/dashboard/_dashboardLayout/medicines/"
  );

  const expiringOnly = !!filters.expiringSoonOnly;
  const lowStockOnly = !!filters.lowStockOnly;

  const { data, isLoading, isError, error, refetch } = useQuery(
    orpcTQClient.medicine.list.queryOptions({
      input: {
        page: filters.page,
        limit: filters.limit,
        search: filters.search,
        searchFields,
        order: filters.order,
        orderField: filters.orderField,
        expiryAlertOnly: expiringOnly ? true : undefined,
        lowStockOnly: lowStockOnly ? true : undefined,
      },
      select: (result) => result.data,
    })
  );

  const { data: statsData } = useQuery(
    orpcTQClient.medicine.stats.queryOptions({
      select: (result) => result.data,
    })
  );

  return (
    <div className="space-y-3">
      <MedicineExpiryAlert
        expiringSoonCount={statsData?.expiringSoonCount ?? 0}
        expiredCount={statsData?.expiredCount ?? 0}
        onShowExpiringSoon={() =>
          setFilters({
            expiringSoonOnly: true,
            lowStockOnly: undefined,
            page: 1,
          })
        }
      />
      <DataTableGlobalSearch
        searchValue={filters.search}
        setSearchValue={setSearchFilter}
        refresh={refetch}
      >
        <Toggle
          variant="outline"
          pressed={expiringOnly}
          onPressedChange={(pressed) =>
            setFilters({
              expiringSoonOnly: pressed ? true : undefined,
              page: 1,
            })
          }
        >
          <AlertTriangle />
          <span>Expiring soon</span>
        </Toggle>
        <Toggle
          variant="outline"
          pressed={lowStockOnly}
          onPressedChange={(pressed) =>
            setFilters({ lowStockOnly: pressed ? true : undefined, page: 1 })
          }
        >
          <span>Low stock</span>
        </Toggle>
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
        {(medicinesData) => (
          <MedicineTable
            data={medicinesData}
            filters={{
              page: filters.page,
              limit: filters.limit,
              search: filters.search,
              order: filters.order,
              orderField: filters.orderField,
            }}
            setFilters={(updatedFilters) => {
              setFilters({
                page: updatedFilters.page,
                limit: updatedFilters.limit,
                order: updatedFilters.order ?? undefined,
                orderField: updatedFilters.orderField ?? undefined,
              });
            }}
          />
        )}
      </QueryStateBoundary>
    </div>
  );
}
