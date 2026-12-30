import { useAtom, useAtomSet } from "@effect-atom/atom-react";
import { Link } from "@tanstack/react-router";
import { Copy, Eye, ReceiptText, Trash2, Wallet } from "lucide-react";
import toast from "react-hot-toast";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import {
  CustomerPaymentCreateDialog,
  openCustomerPaymentCreateDialog,
} from "#/features/customer/components/CustomerPaymentCreateDialog";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import type { ListSaleContractType } from "../../api/sale.contract";
import { openSaleDeleteDialog, SaleDeleteDialog } from "../SaleDeleteDialog";
import { openSaleViewDialog, SaleViewDialog } from "../SaleViewDialog";

type SaleTableRowDataType =
  ListSaleContractType["output"]["data"]["data"][number];

export function SaleTableRowAction({
  saleData,
}: {
  saleData: SaleTableRowDataType;
}) {
  const [openViewDialog, setOpenViewDialog] = useAtom(
    openSaleViewDialog(saleData.id)
  );
  const setOpenDeleteDialog = useAtomSet(openSaleDeleteDialog(saleData.id));
  const [openPaymentDialog, setOpenPaymentDialog] = useAtom(
    openCustomerPaymentCreateDialog(saleData.id)
  );
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "sale", action: "delete" },
  ]);
  const isAllowCreatePayment = usePermissionCheck([
    { level: "system", resource: "customer_payment", action: "create" },
  ]);
  const customer = saleData.customer;

  const handleCopyInvoiceNo = async () => {
    try {
      await navigator.clipboard.writeText(saleData.invoiceNo);
      toast.success(`Invoice ${saleData.invoiceNo} copied`);
    } catch {
      toast.error("Could not copy invoice number");
    }
  };

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenViewDialog(true)}>
          <ReceiptText />
          <span>View sale</span>
        </DropdownMenuItem>
        {isAllowCreatePayment && customer && saleData.dueAmount > 0 && (
          <DropdownMenuItem onClick={() => setOpenPaymentDialog(true)}>
            <Wallet />
            <span>New payment</span>
          </DropdownMenuItem>
        )}
        {customer && (
          <DropdownMenuItem
            nativeButton={false}
            render={
              <Link
                to="/dashboard/customers/$customerId"
                params={{ customerId: customer.id }}
                search={{ tab: "details" }}
              />
            }
          >
            <Eye />
            <span>Customer details</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onClick={() => {
            void handleCopyInvoiceNo();
          }}
        >
          <Copy />
          <span>Copy invoice no</span>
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

      {openViewDialog && <SaleViewDialog saleId={saleData.id} />}

      {openPaymentDialog && customer && (
        <CustomerPaymentCreateDialog
          customerId={customer.id}
          saleId={saleData.id}
        />
      )}

      {isAllowDelete && <SaleDeleteDialog saleId={saleData.id} />}
    </>
  );
}
