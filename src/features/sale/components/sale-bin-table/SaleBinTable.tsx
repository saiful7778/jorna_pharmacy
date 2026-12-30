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

import { useRemoveAllSale, useRestoreAllSale } from "../../api/sale.api.hook";
import type { ListSaleBinContractType } from "../../api/saleDelete.contract";
import { saleBinTableColumn } from "./saleBinTableColumn";

interface SaleBinTableProps {
  data: ListSaleBinContractType["output"]["data"];
  filters: FiltersType;
  setFilters: (filters: Omit<FiltersType, "search">) => void;
}

const openRemoveAllSaleDialog = Atom.make(false).pipe(Atom.keepAlive);

export function SaleBinTable({ data, filters, setFilters }: SaleBinTableProps) {
  const [openRemoveAllDialog, setOpenRemoveAllDialog] = useAtom(
    openRemoveAllSaleDialog
  );

  const table = useDataTable({
    data: data.data,
    columns: saleBinTableColumn,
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

  const selectedSaleIds = () =>
    table.getFilteredSelectedRowModel().rows.map((row) => row.original.id);

  const { mutate: restoreAllSales, isPending: isRestoringAll } =
    useRestoreAllSale({
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
      },
    });

  const { mutate: removeAllSales, isPending: isRemovingAll } = useRemoveAllSale(
    {
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
        setOpenRemoveAllDialog(false);
      },
    }
  );

  return (
    <>
      <DataTable
        table={table}
        actionBar={
          <DataTableActionBar table={table}>
            <DataTableActionBarSelection table={table} />
            <DataTableActionBarAction
              isPending={isRestoringAll}
              onClick={() => restoreAllSales({ saleIds: selectedSaleIds() })}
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
        onDelete={() => removeAllSales({ saleIds: selectedSaleIds() })}
      />
    </>
  );
}
