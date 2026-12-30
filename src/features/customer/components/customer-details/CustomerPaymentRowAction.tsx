import { useAtom } from "@effect-atom/atom-react";
import { ReceiptText } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import {
  openSaleViewDialog,
  SaleViewDialog,
} from "#/features/sale/components/SaleViewDialog";

export function CustomerPaymentRowAction({
  saleId,
  dialogKey = saleId,
}: {
  saleId: string;
  dialogKey?: string;
}) {
  const [openViewDialog, setOpenViewDialog] = useAtom(
    openSaleViewDialog(dialogKey)
  );

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenViewDialog(true)}>
          <ReceiptText />
          <span>View sale</span>
        </DropdownMenuItem>
      </DataTableRowMenu>

      {openViewDialog && (
        <SaleViewDialog saleId={saleId} dialogKey={dialogKey} />
      )}
    </>
  );
}
