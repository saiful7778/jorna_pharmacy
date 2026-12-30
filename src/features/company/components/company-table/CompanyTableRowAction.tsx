import { useAtomSet } from "@effect-atom/atom-react";
import { Link } from "@tanstack/react-router";
import { Edit, Eye, Trash2 } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import type { ListCompanyContractType } from "../../api/company.contract";
import {
  CompanyDeleteDialog,
  openCompanyDeleteDialog,
} from "../CompanyDeleteDialog";
import {
  CompanyUpdateDialog,
  openCompanyUpdateDialog,
} from "../CompanyUpdateDialog";

export function CompanyTableRowAction({
  companyData,
}: {
  companyData: ListCompanyContractType["output"]["data"]["data"][number];
}) {
  const setOpenUpdateDialog = useAtomSet(
    openCompanyUpdateDialog(companyData.id)
  );
  const setOpenDeleteDialog = useAtomSet(
    openCompanyDeleteDialog(companyData.id)
  );
  const isAllowUpdate = usePermissionCheck([
    { level: "system", resource: "company", action: "update" },
  ]);
  const isAllowDelete = usePermissionCheck([
    { level: "system", resource: "company", action: "delete" },
  ]);

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem
          nativeButton={false}
          render={
            <Link
              to="/dashboard/companies/$companyId"
              params={{ companyId: companyData.id }}
              search={{ tab: "details" }}
            />
          }
        >
          <Eye />
          <span>Details</span>
        </DropdownMenuItem>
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
        <CompanyUpdateDialog
          companyId={companyData.id}
          companyData={companyData}
        />
      )}
      {isAllowDelete && <CompanyDeleteDialog companyId={companyData.id} />}
    </>
  );
}
