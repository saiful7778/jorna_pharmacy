import { Trash } from "lucide-react";

import { DataTable } from "#/components/data-table/data-table";
import {
  DataTableActionBar,
  DataTableActionBarAction,
  DataTableActionBarSelection,
} from "#/components/data-table/data-table-action-bar";
import { DataTableToolbar } from "#/components/data-table/data-table-toolbar";
import { useDataTable } from "#/hooks/use-data-table";
import type { FiltersType } from "#/types/data-table";

import { useExpenseDeleteAll } from "../../api/expense.api.hook";
import type { ListExpenseContractType } from "../../api/expense.contract";
import { expenseTableColumn } from "./expenseTableColumn";

interface ExpenseTableProps {
  data: ListExpenseContractType["output"]["data"];
  filters: FiltersType;
  setFilters: (filters: Omit<FiltersType, "search">) => void;
}

export function ExpenseTable({ data, filters, setFilters }: ExpenseTableProps) {
  const table = useDataTable({
    data: data.data,
    columns: expenseTableColumn,
    pageCount: data.meta.pageCount,
    getRowId: (row) => row.id,
    filters,
    setFilters,
    meta: {
      queryKeys: {
        searchText: filters.search ?? undefined,
      },
    },
  });

  const { mutate: deleteAllExpenses, isPending: isDeletingAll } =
    useExpenseDeleteAll({
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
      },
    });

  return (
    <DataTable
      table={table}
      emptyMessage="No expenses yet"
      actionBar={
        <DataTableActionBar table={table}>
          <DataTableActionBarSelection table={table} />
          <DataTableActionBarAction
            variant="destructive"
            isPending={isDeletingAll}
            onClick={() =>
              deleteAllExpenses({
                expenseIds: table
                  .getFilteredSelectedRowModel()
                  .rows.map((row) => row.original.id),
              })
            }
          >
            <Trash />
            <span>Delete All</span>
          </DataTableActionBarAction>
        </DataTableActionBar>
      }
    >
      <DataTableToolbar table={table} />
    </DataTable>
  );
}
