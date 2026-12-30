import { useAtom } from "@effect-atom/atom-react";
import { Eye } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";

import {
  openSaleClosingViewDialog,
  SaleClosingViewDialog,
} from "../SaleClosingViewDialog";

export function SaleClosingTableRowAction({
  saleClosingId,
}: {
  saleClosingId: string;
}) {
  const [openViewDialog, setOpenViewDialog] = useAtom(
    openSaleClosingViewDialog(saleClosingId)
  );

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenViewDialog(true)}>
          <Eye />
          <span>View closing</span>
        </DropdownMenuItem>
      </DataTableRowMenu>

      {openViewDialog && (
        <SaleClosingViewDialog saleClosingId={saleClosingId} />
      )}
    </>
  );
}
