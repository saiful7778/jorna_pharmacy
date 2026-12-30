import { useAtomSet } from "@effect-atom/atom-react";
import { Link } from "@tanstack/react-router";
import { Landmark, Plus, Receipt, ShoppingCart } from "lucide-react";

import { Button } from "#/components/ui/button";
import { manageOrList } from "#/constant/sidebarLinks";
import {
  openPurchaseCreateDialog,
  PurchaseCreateDialog,
} from "#/features/purchase/components/PurchaseCreateDialog";
import {
  openSaleCreateDialog,
  SaleCreateDialog,
} from "#/features/sale/components/SaleCreateDialog";
import { usePermissionCheck } from "#/hooks/use-permission-check";

export function DashboardQuickActions() {
  const setOpenSaleCreateDialog = useAtomSet(openSaleCreateDialog);
  const setOpenPurchaseCreateDialog = useAtomSet(openPurchaseCreateDialog);

  const canCreateSale = usePermissionCheck([
    { level: "system", resource: "sale", action: "manage" },
    { level: "system", resource: "sale", action: "create" },
  ]);
  const canCreatePurchase = usePermissionCheck([
    { level: "system", resource: "purchase", action: "manage" },
    { level: "system", resource: "purchase", action: "create" },
  ]);
  const canOpenSales = usePermissionCheck(manageOrList("sale"));
  const canOpenPurchases = usePermissionCheck(manageOrList("purchase"));
  const canOpenSaleClosings = usePermissionCheck(manageOrList("sale_closing"));

  if (
    !canCreateSale &&
    !canCreatePurchase &&
    !canOpenSales &&
    !canOpenPurchases &&
    !canOpenSaleClosings
  ) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {canCreateSale && (
        <>
          <Button onClick={() => setOpenSaleCreateDialog(true)}>
            <Plus aria-hidden />
            <span>New sale</span>
          </Button>
          <SaleCreateDialog />
        </>
      )}
      {canOpenSales && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/dashboard/sales" />}
        >
          <Receipt aria-hidden />
          <span>All sales</span>
        </Button>
      )}
      {canCreatePurchase && (
        <>
          <Button onClick={() => setOpenPurchaseCreateDialog(true)}>
            <ShoppingCart aria-hidden />
            <span>New Purchase</span>
          </Button>
          <PurchaseCreateDialog />
        </>
      )}
      {canOpenPurchases && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/dashboard/companies/purchases" />}
        >
          <Receipt aria-hidden />
          <span>All purchases</span>
        </Button>
      )}
      {canOpenSaleClosings && (
        <Button
          variant="outline"
          nativeButton={false}
          render={<Link to="/dashboard/sale-closings" />}
        >
          <Landmark aria-hidden />
          <span>Daily sale</span>
        </Button>
      )}
    </div>
  );
}
