import { useAtom } from "@effect-atom/atom-react";
import { ReceiptText } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import {
  openPurchaseViewDialog,
  PurchaseViewDialog,
} from "#/features/purchase/components/PurchaseViewDialog";

export function CompanyPaymentRowAction({
  purchaseId,
  dialogKey = purchaseId,
}: {
  purchaseId: string;
  dialogKey?: string;
}) {
  const [openViewDialog, setOpenViewDialog] = useAtom(
    openPurchaseViewDialog(dialogKey)
  );

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenViewDialog(true)}>
          <ReceiptText />
          <span>View purchase</span>
        </DropdownMenuItem>
      </DataTableRowMenu>

      {openViewDialog && (
        <PurchaseViewDialog purchaseId={purchaseId} dialogKey={dialogKey} />
      )}
    </>
  );
}
