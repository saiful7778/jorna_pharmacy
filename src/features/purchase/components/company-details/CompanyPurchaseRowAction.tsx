import { useAtom, useAtomSet } from "@effect-atom/atom-react";
import { ReceiptText, Trash2 } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import {
  openPurchaseDeleteDialog,
  PurchaseDeleteDialog,
} from "../PurchaseDeleteDialog";
import {
  openPurchaseViewDialog,
  PurchaseViewDialog,
} from "../PurchaseViewDialog";

export function CompanyPurchaseRowAction({
  purchaseId,
}: {
  purchaseId: string;
}) {
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "purchase", action: "delete" },
  ]);
  const [openViewDialog, setOpenViewDialog] = useAtom(
    openPurchaseViewDialog(purchaseId)
  );
  const setOpenDeleteDialog = useAtomSet(openPurchaseDeleteDialog(purchaseId));

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenViewDialog(true)}>
          <ReceiptText />
          <span>View purchase</span>
        </DropdownMenuItem>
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

      {isAllowDelete && <PurchaseDeleteDialog purchaseId={purchaseId} />}

      {openViewDialog && <PurchaseViewDialog purchaseId={purchaseId} />}
    </>
  );
}
