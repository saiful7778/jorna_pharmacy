import { useAtomSet } from "@effect-atom/atom-react";
import { Edit } from "lucide-react";

import DataTableRowMenu from "#/components/data-table/data-table-row-menu";
import { DropdownMenuItem } from "#/components/ui/dropdown-menu";
import { usePermissionCheck } from "#/hooks/use-permission-check";

import type { ListMedicineContractType } from "../../api/medicine.contract";
import {
  MedicineUpdateDialog,
  openMedicineUpdateDialog,
} from "../MedicineUpdateDialog";

export function MedicineTableRowAction({
  medicineData,
}: {
  medicineData: ListMedicineContractType["output"]["data"]["data"][number];
}) {
  const setOpenUpdateDialog = useAtomSet(
    openMedicineUpdateDialog(medicineData.id)
  );
  const isAllowUpdate = usePermissionCheck([
    { level: "system", resource: "medicine", action: "update" },
  ]);

  if (!isAllowUpdate) {
    return null;
  }

  return (
    <>
      <DataTableRowMenu>
        <DropdownMenuItem onClick={() => setOpenUpdateDialog(true)}>
          <Edit />
          <span>Update</span>
        </DropdownMenuItem>
      </DataTableRowMenu>

      <MedicineUpdateDialog
        medicineId={medicineData.id}
        medicineData={medicineData}
      />
    </>
  );
}
