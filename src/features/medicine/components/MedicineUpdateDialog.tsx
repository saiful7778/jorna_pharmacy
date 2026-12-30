import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { CheckboxField } from "#/components/form-fields/CheckboxField";
import { InputField } from "#/components/form-fields/InputField";
import { SelectField } from "#/components/form-fields/SelectField";
import { Button } from "#/components/ui/button";
import { ButtonSpinner } from "#/components/ui/button-spinner";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogResponsiveBody,
  DialogResponsiveContent,
  DialogStickyFooter,
  DialogStickyHeader,
  DialogTitle,
} from "#/components/ui/dialog";
import { FieldGroup } from "#/components/ui/field";
import { CompanySearchableInputField } from "#/features/company/components/CompanySearchableInputField";

import { useMedicineUpdate } from "../api/medicine.api.hook";
import type { ListMedicineContractType } from "../api/medicine.contract";
import { medicineUpdateSchema } from "../medicine.schema";
import type {
  MedicineUpdateInputType,
  MedicineUpdateType,
} from "../medicine.schema";
import { medicineTypeOptions } from "./medicineTypeOptions";

// eslint-disable-next-line react-refresh/only-export-components
export const openMedicineUpdateDialog = Atom.family((_medicineId: string) =>
  Atom.make(false)
);

export function MedicineUpdateDialog({
  medicineId,
  medicineData,
}: {
  medicineId: string;
  medicineData: ListMedicineContractType["output"]["data"]["data"][number];
}) {
  const [open, setOpen] = useAtom(openMedicineUpdateDialog(medicineId));
  const form = useForm<MedicineUpdateInputType, unknown, MedicineUpdateType>({
    resolver: zodResolver(medicineUpdateSchema),
    values: {
      medicineId,
      name: medicineData.name,
      genericName: medicineData.genericName ?? "",
      strength: medicineData.strength ?? "",
      companyId: medicineData.companyId ?? undefined,
      type: medicineData.type,
      baseUnit: medicineData.baseUnit,
      rackLocation: medicineData.rackLocation ?? "",
      minimumStock: medicineData.minimumStock,
      isActive: medicineData.isActive,
    },
  });

  const { mutate, isPending } = useMedicineUpdate<keyof MedicineUpdateType>({
    onSuccess: () => {
      setOpen(false);
    },
    onValidationErrors: (fields) => {
      fields.forEach(({ fieldName, message }) => {
        form.setError(fieldName, { message });
      });
    },
  });

  const handleSubmit = form.handleSubmit((values) => {
    mutate({ ...values, medicineId });
  });

  const formId = "medicine_update_form";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>Update &quot;{medicineData.name}&quot;</DialogTitle>
          <DialogDescription>
            Update the catalog details. Stock, price, and expiry are controlled
            by purchases and cannot be edited here.
          </DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              <InputField
                control={form.control}
                name="name"
                label="Name"
                placeholder="Medicine name"
                disabled={isPending}
                requiredField
              />
              <CheckboxField
                control={form.control}
                name="isActive"
                label="Is medicine active"
                disabled={isPending}
              />
              <InputField
                control={form.control}
                name="genericName"
                label="Generic name"
                placeholder="Generic name"
                disabled={isPending}
              />
              <InputField
                control={form.control}
                name="strength"
                label="Strength"
                placeholder="e.g. 500mg"
                disabled={isPending}
              />
              <CompanySearchableInputField
                control={form.control}
                name="companyId"
                label="Company"
                defaultOpen
                placeholder="Search company"
                disabled={isPending}
              />
              <SelectField
                control={form.control}
                name="type"
                label="Type"
                options={medicineTypeOptions}
                disabled={isPending}
                requiredField
              />
              <InputField
                control={form.control}
                name="baseUnit"
                label="Base unit"
                placeholder="e.g. strip, bottle"
                disabled={isPending}
                requiredField
              />
              <InputField
                control={form.control}
                name="rackLocation"
                label="Rack location"
                placeholder="e.g. A-1"
                disabled={isPending}
              />
              <InputField
                control={form.control}
                name="minimumStock"
                label="Minimum stock"
                type="number"
                min={0}
                disabled={isPending}
              />
            </FieldGroup>
          </form>
        </DialogResponsiveBody>

        <DialogStickyFooter>
          <DialogClose
            render={
              <Button type="button" variant="outline" disabled={isPending} />
            }
          >
            Cancel
          </DialogClose>
          <ButtonSpinner form={formId} type="submit" isLoading={isPending}>
            Update
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}
