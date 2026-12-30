import { useAtomSet } from "@effect-atom/atom-react";
import { Edit, Trash2 } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import type { ListExpenseContractType } from "../../api/expense.contract";
import {
  ExpenseDeleteDialog,
  openExpenseDeleteDialog,
} from "../ExpenseDeleteDialog";
import {
  ExpenseUpdateDialog,
  openExpenseUpdateDialog,
} from "../ExpenseUpdateDialog";

export function ExpenseTableRowAction({
  expenseData,
}: {
  expenseData: ListExpenseContractType["output"]["data"]["data"][number];
}) {
  const setOpenUpdateDialog = useAtomSet(
    openExpenseUpdateDialog(expenseData.id)
  );
  const setOpenDeleteDialog = useAtomSet(
    openExpenseDeleteDialog(expenseData.id)
  );
  const isAllowUpdate = usePermissionCheck([
    { level: "system", resource: "expense", action: "manage" },
    { level: "system", resource: "expense", action: "update" },
  ]);
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "expense", action: "manage" },
    { level: "system", resource: "expense", action: "delete" },
  ]);

  return (
    <>
      <DataTableRowMenu>
        {isAllowUpdate && (
          <DropdownMenuItem onClick={() => setOpenUpdateDialog(true)}>
            <Edit />
            <span>Update</span>
          </DropdownMenuItem>
        )}
        {isAllowDelete && (
          <DropdownMenuItem
            variant="destructive"
            onClick={() => setOpenDeleteDialog(true)}
          >
            <Trash2 />
            <span>Delete</span>
          </DropdownMenuItem>
        )}
      </DataTableRowMenu>

      {isAllowUpdate && (
        <ExpenseUpdateDialog
          expenseId={expenseData.id}
          expenseData={expenseData}
        />
      )}
      {isAllowDelete && <ExpenseDeleteDialog expenseId={expenseData.id} />}
    </>
  );
}
