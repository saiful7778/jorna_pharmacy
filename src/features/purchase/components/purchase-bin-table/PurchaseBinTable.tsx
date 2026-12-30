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
  useRemoveAllPurchase,
  useRestoreAllPurchase,
} from "../../api/purchaseDelete.api.hook";
import type { ListPurchaseBinContractType } from "../../api/purchaseDelete.contract";
import { purchaseBinTableColumn } from "./purchaseBinTableColumn";

interface PurchaseBinTableProps {
  data: ListPurchaseBinContractType["output"]["data"];
  filters: FiltersType;
  setFilters: (filters: Omit<FiltersType, "search">) => void;
}

const openRemoveAllPurchaseDialog = Atom.make(false).pipe(Atom.keepAlive);

export function PurchaseBinTable({
  data,
  filters,
  setFilters,
}: PurchaseBinTableProps) {
  const [openRemoveAllDialog, setOpenRemoveAllDialog] = useAtom(
    openRemoveAllPurchaseDialog
  );

  const table = useDataTable({
    data: data.data,
    columns: purchaseBinTableColumn,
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

  const selectedPurchaseIds = () =>
    table.getFilteredSelectedRowModel().rows.map((row) => row.original.id);

  const { mutate: restoreAllPurchases, isPending: isRestoringAll } =
    useRestoreAllPurchase({
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
      },
    });

  const { mutate: removeAllPurchases, isPending: isRemovingAll } =
    useRemoveAllPurchase({
      onSuccess: () => {
        table.toggleAllRowsSelected(false);
        setOpenRemoveAllDialog(false);
      },
    });

  return (
    <>
      <DataTable
        table={table}
        actionBar={
          <DataTableActionBar table={table}>
            <DataTableActionBarSelection table={table} />
            <DataTableActionBarAction
              isPending={isRestoringAll}
              onClick={() =>
                restoreAllPurchases({ purchaseIds: selectedPurchaseIds() })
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
        onDelete={() =>
          removeAllPurchases({ purchaseIds: selectedPurchaseIds() })
        }
      />
    </>
  );
}
