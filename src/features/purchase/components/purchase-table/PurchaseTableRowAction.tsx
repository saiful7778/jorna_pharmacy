import { useAtom, useAtomSet } from "@effect-atom/atom-react";
import { Link } from "@tanstack/react-router";
import { BanknoteCheck, Eye, ReceiptText, Trash2 } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import {
  CompanyPaymentCreateDialog,
  openCompanyPaymentCreateDialog,
} from "#/features/company/components/CompanyPaymentCreateDialog";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import type { ListPurchaseContractType } from "../../api/purchase.contract";
import {
  openPurchaseDeleteDialog,
  PurchaseDeleteDialog,
} from "../PurchaseDeleteDialog";
import {
  openPurchaseViewDialog,
  PurchaseViewDialog,
} from "../PurchaseViewDialog";

export function PurchaseTableRowAction({
  purchaseData,
}: {
  purchaseData: ListPurchaseContractType["output"]["data"]["data"][number];
}) {
  const isAllowCreatePayment = usePermissionCheck([
    { level: "system", resource: "company_payment", action: "create" },
  ]);
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "purchase", action: "delete" },
  ]);
  const [openPaymentDialog, setOpenPaymentDialog] = useAtom(
    openCompanyPaymentCreateDialog(purchaseData.id)
  );
  const [openViewDialog, setOpenViewDialog] = useAtom(
    openPurchaseViewDialog(purchaseData.id)
  );
  const setOpenDeleteDialog = useAtomSet(
    openPurchaseDeleteDialog(purchaseData.id)
  );

  const isDue = purchaseData.totalAmount > purchaseData.paidAmount;

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenViewDialog(true)}>
          <ReceiptText />
          <span>View purchase</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          nativeButton={false}
          render={
            <Link
              to="/dashboard/companies/$companyId"
              params={{ companyId: purchaseData.company.id }}
              search={{ tab: "purchase" }}
            />
          }
        >
          <Eye />
          <span>View company</span>
        </DropdownMenuItem>
        {isAllowCreatePayment && isDue && (
          <DropdownMenuItem onClick={() => setOpenPaymentDialog(true)}>
            <BanknoteCheck />
            <span>New payment</span>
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

      {isAllowDelete && <PurchaseDeleteDialog purchaseId={purchaseData.id} />}

      {openViewDialog && <PurchaseViewDialog purchaseId={purchaseData.id} />}

      {openPaymentDialog && (
        <CompanyPaymentCreateDialog
          companyId={purchaseData.company.id}
          purchaseId={purchaseData.id}
        />
      )}
    </>
  );
}
