import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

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
import { FieldGroup, FieldLegend, FieldSet } from "#/components/ui/field";
import { CompanySelectorField } from "#/features/company/components/CompanySelectorField";

import { useMedicineCreate } from "../api/medicine.api.hook";
import { medicineCreateSchema } from "../medicine.schema";
import type {
  MedicineCreateInputType,
  MedicineCreateType,
} from "../medicine.schema";
import { medicineTypeOptions } from "./medicineTypeOptions";

// eslint-disable-next-line react-refresh/only-export-components
export const openMedicineCreateDialog = Atom.make(false).pipe(Atom.keepAlive);

export function MedicineCreateDialog() {
  const [open, setOpen] = useAtom(openMedicineCreateDialog);

  const form = useForm<MedicineCreateInputType, unknown, MedicineCreateType>({
    resolver: zodResolver(medicineCreateSchema),
    defaultValues: {
      name: "",
      genericName: "",
      strength: "",
      companyId: undefined,
      type: "tablet",
      baseUnit: "strip",
      rackLocation: "",
      minimumStock: 0,
    },
  });

  const { mutate, isPending } = useMedicineCreate<keyof MedicineCreateType>({
    onSuccess: () => {
      form.reset();
      setOpen(false);
    },
    onValidationErrors: (fields) => {
      fields.forEach(({ fieldName, message }) => {
        form.setError(fieldName, { message });
      });
    },
  });

  const handleSubmit = form.handleSubmit((values) => {
    mutate(values);
  });

  const formId = "medicine_create_form";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>Add medicine</DialogTitle>
          <DialogDescription>
            Add a medicine to the catalog. Stock, price, and expiry come from
            purchases, so they are not entered here.
          </DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              <FieldSet>
                <FieldLegend>Medicine details</FieldLegend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField
                    control={form.control}
                    name="name"
                    label="Name"
                    placeholder="Medicine name"
                    disabled={isPending}
                    requiredField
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
                  <SelectField
                    control={form.control}
                    name="type"
                    label="Type"
                    options={medicineTypeOptions}
                    disabled={isPending}
                    requiredField
                  />
                  <CompanySelectorField
                    control={form.control}
                    name="companyId"
                    label="Company"
                    fetchApi={open}
                    disabled={isPending}
                  />
                </div>
              </FieldSet>

              <FieldSet>
                <FieldLegend>Inventory & storage</FieldLegend>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                    name="minimumStock"
                    label="Minimum stock"
                    type="number"
                    min={0}
                    placeholder="0"
                    disabled={isPending}
                  />
                  <InputField
                    control={form.control}
                    name="rackLocation"
                    label="Rack location"
                    placeholder="e.g. A-1"
                    disabled={isPending}
                  />
                </div>
              </FieldSet>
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
            Create
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}
