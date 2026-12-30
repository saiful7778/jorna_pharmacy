import { Atom, useAtom } from "@effect-atom/atom-react";
import { RotateCcw, Trash2 } from "lucide-react";

import { DataTable } from "#/components/data-table/data-table";
import {
  DataTableActionBar,
  DataTableActionBarAction,
  DataTableActionBarSelection,
} from "#/components/data-table/data-table-action-bar";
import { DataTableToolbar } from "#/components/data-table/data-table-toolbar";
import { DeleteDialog } from "#/components/DeleteDialog";
import { useDataTable } from "#/hooks/use-data-table";
import type { FiltersType } from "#/types/data-table";

import {
  useExpenseRemoveAll,
  useExpenseRestoreAll,
} from "../../api/expense.api.hook";
import type { ListExpenseBinContractType } from "../../api/expense.contract";
import { expenseBinTableColumn } from "./expenseBinTableColumn";

interface ExpenseBinTableProps {
  data: ListExpenseBinContractType["output"]["data"];
  filters: FiltersType;
  setFilters: (filters: Omit<FiltersType, "search">) => void;
}

const openRemoveAllExpenseDialog = Atom.make(false).pipe(Atom.keepAlive);

export function ExpenseBinTable({
  data,
  filters,
  setFilters,
}: ExpenseBinTableProps) {
  const [openRemoveAllDialog, setOpenRemoveAllDialog] = useAtom(
    openRemoveAllExpenseDialog
  );

  const table = useDataTable({
    data: data.data,
    columns: expenseBinTableColumn,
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

  const selectedExpenseIds = () =>
    table.getFilteredSelectedRowModel().rows.map((row) => row.original.id);

  const { mutate: restoreAllExpenses, isPending: isRestoringAll } =
    useExpenseRestoreAll({
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
      },
    });

  const { mutate: removeAllExpenses, isPending: isRemovingAll } =
    useExpenseRemoveAll({
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
        setOpenRemoveAllDialog(false);
      },
    });

  return (
    <>
      <DataTable
        table={table}
        emptyMessage="No expenses in bin"
        actionBar={
          <DataTableActionBar table={table}>
            <DataTableActionBarSelection table={table} />
            <DataTableActionBarAction
              isPending={isRestoringAll}
              onClick={() =>
                restoreAllExpenses({ expenseIds: selectedExpenseIds() })
              }
            >
              <RotateCcw />
              <span>Restore All</span>
            </DataTableActionBarAction>
            <DataTableActionBarAction
              variant="destructive"
              isPending={isRemovingAll}
              onClick={() => setOpenRemoveAllDialog(true)}
            >
              <Trash2 />
              <span>Delete All</span>
            </DataTableActionBarAction>
          </DataTableActionBar>
        }
      >
        <DataTableToolbar table={table} />
      </DataTable>

      <DeleteDialog
        openDialog={openRemoveAllDialog}
        setOpenDialog={setOpenRemoveAllDialog}
        isDeleteing={isRemovingAll}
        mode="permanent"
        onDelete={() => removeAllExpenses({ expenseIds: selectedExpenseIds() })}
      />
    </>
  );
}
