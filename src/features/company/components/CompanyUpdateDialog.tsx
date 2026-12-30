import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";

import { CheckboxField } from "#/components/form-fields/CheckboxField";
import { InputField } from "#/components/form-fields/InputField";
import { PhoneInputField } from "#/components/form-fields/PhoneInputField";
import { TextareaField } from "#/components/form-fields/TextareaField";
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

import { useCompanyUpdate } from "../api/company.api.hook";
import { companyUpdateSchema } from "../company.schema";
import type { CompanyUpdateType } from "../company.schema";

// eslint-disable-next-line react-refresh/only-export-components
export const openCompanyUpdateDialog = Atom.family((_companyId: string) =>
  Atom.make(false)
);

export function CompanyUpdateDialog({
  companyId,
  companyData,
}: {
  companyId: string;
  companyData: {
    name: string;
    phone?: string | null | undefined;
    address?: string | null | undefined;
    note?: string | null | undefined;
    isActive: boolean;
  };
}) {
  const [open, setOpen] = useAtom(openCompanyUpdateDialog(companyId));
  const form = useForm<CompanyUpdateType>({
    resolver: zodResolver(companyUpdateSchema),
    defaultValues: {
      companyId,
      name: companyData.name,
      phone: companyData.phone ?? "",
      address: companyData.address ?? "",
      note: companyData.note ?? "",
      isActive: companyData.isActive,
    },
  });

  const { mutate, isPending } = useCompanyUpdate<keyof CompanyUpdateType>({
    onSuccess: () => {
      setOpen(false);
    },
    onValidationErrors: (fields) => {
      fields.forEach(({ fieldName, message }) => {
        form.setError(fieldName, {
          message,
        });
      });
    },
  });

  const handleSubmit = form.handleSubmit((values) => {
    mutate({ ...values, companyId });
  });

  const formId = "company_update_form";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-3xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>Update &quot;{companyData.name}&quot;</DialogTitle>
          <DialogDescription>Carefully update company data</DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              <InputField
                control={form.control}
                name="name"
                label="Name"
                placeholder="Company name"
                disabled={isPending}
                requiredField
              />
              <CheckboxField
                control={form.control}
                name="isActive"
                label="Is Company active"
                disabled={isPending}
              />
              <PhoneInputField
                control={form.control}
                name="phone"
                label="Number"
                placeholder="Company phone number"
                defaultCountry="BD"
                disabled={isPending}
              />
              <InputField
                control={form.control}
                name="address"
                label="Address"
                placeholder="Company address"
                disabled={isPending}
              />
              <TextareaField
                control={form.control}
                name="note"
                label="Note"
                placeholder="Notes"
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
