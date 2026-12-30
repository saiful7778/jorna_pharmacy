import { Atom, useAtom } from "@effect-atom/atom-react";
import { RotateCcw, Trash2 } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DeleteDialog } from "#/components/DeleteDialog";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import {
  useExpenseRemove,
  useExpenseRestore,
} from "../../api/expense.api.hook";
import type { ListExpenseBinContractType } from "../../api/expense.contract";

const openRemoveExpenseDialog = Atom.family((_expenseId: string) =>
  Atom.make(false)
);

export function ExpenseBinTableRowAction({
  expenseData,
}: {
  expenseData: ListExpenseBinContractType["output"]["data"]["data"][number];
}) {
  const [openRemoveDialog, setOpenRemoveDialog] = useAtom(
    openRemoveExpenseDialog(expenseData.id)
  );
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "expense", action: "manage" },
    { level: "system", resource: "expense", action: "delete" },
  ]);

  const { mutate: restoreExpense, isPending: isRestoring } =
    useExpenseRestore();
  const { mutate: removeExpense, isPending: isRemoving } = useExpenseRemove({
    onSuccess: () => setOpenRemoveDialog(false),
  });

  return (
    <>
      <DataTableRowMenu>
        {isAllowDelete && (
          <DropdownMenuItem
            disabled={isRestoring}
            onClick={() => restoreExpense({ expenseId: expenseData.id })}
          >
            <RotateCcw />
            <span>Restore</span>
          </DropdownMenuItem>
        )}
        {isAllowDelete && (
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenRemoveDialog(true)}
          >
            <Trash2 />
            <span>Delete permanently</span>
          </DropdownMenuItem>
        )}
      </DataTableRowMenu>

      {isAllowDelete && (
        <DeleteDialog
          openDialog={openRemoveDialog}
          setOpenDialog={setOpenRemoveDialog}
          isDeleteing={isRemoving}
          mode="permanent"
          onDelete={() => removeExpense({ expenseId: expenseData.id })}
        />
      )}
    </>
  );
}
