import { useEffect, useRef } from "react";

import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Wallet } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { InputAddonField } from "#/components/form-fields/InputAddonField";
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
import { PurchaseSelectorField } from "#/features/purchase/components/PurchaseSelectorField";

import { useCompanyPaymentCreate } from "../api/companyPayment.api.hook";
import { companyPaymentCreateSchema } from "../company.schema";
import type {
  CompanyPaymentCreateInputType,
  CompanyPaymentCreateType,
} from "../company.schema";
import { CompanySelectorField } from "./CompanySelectorField";

// eslint-disable-next-line react-refresh/only-export-components
export const openCompanyPaymentCreateDialog = Atom.family(
  (_dialogKey: string) => Atom.make(false)
);

export function CompanyPaymentCreateDialog({
  companyId,
  purchaseId,
  dialogKey: dialogKeyProp,
}: {
  companyId?: string;
  purchaseId?: string;
  dialogKey?: string;
}) {
  const dialogKey = dialogKeyProp ?? purchaseId ?? companyId ?? "default";
  const [open, setOpen] = useAtom(openCompanyPaymentCreateDialog(dialogKey));
  const form = useForm<
    CompanyPaymentCreateInputType,
    unknown,
    CompanyPaymentCreateType
  >({
    resolver: zodResolver(companyPaymentCreateSchema),
    defaultValues: {
      companyId: companyId ?? "",
      purchaseId,
      amount: "",
      note: "",
    },
  });

  const { reset, setValue } = form;

  useEffect(() => {
    if (!open) return;

    reset({
      companyId: companyId ?? "",
      purchaseId,
      amount: "",
      note: "",
    });
  }, [companyId, purchaseId, open, reset]);

  const formCompanyId = useWatch({
    control: form.control,
    name: "companyId",
    defaultValue: companyId ?? "",
  });

  const previousCompanyIdRef = useRef(formCompanyId);

  useEffect(() => {
    if (companyId) return;

    if (previousCompanyIdRef.current !== formCompanyId) {
      setValue("purchaseId", undefined);
      previousCompanyIdRef.current = formCompanyId;
    }
  }, [companyId, formCompanyId, setValue]);

  const { mutate, isPending } = useCompanyPaymentCreate<
    keyof CompanyPaymentCreateType
  >({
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
    mutate(values);
  });

  const formId = "company_payment_create_form";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>New payment</DialogTitle>
          <DialogDescription>
            Record a payment received from this company
          </DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              {!companyId && (
                <CompanySelectorField
                  control={form.control}
                  name="companyId"
                  label="Company"
                  requiredField
                  fetchApi={open}
                  disabled={isPending}
                />
              )}
              {formCompanyId && (
                <PurchaseSelectorField
                  control={form.control}
                  name="purchaseId"
                  companyId={formCompanyId}
                  label="Against purchase"
                  description="Leave empty to record a general payment"
                  fetchApi={open}
                  disabled={isPending}
                />
              )}
              <InputAddonField
                control={form.control}
                name="amount"
                label="Amount"
                type="number"
                inputMode="numeric"
                min={1}
                step={1}
                firstAddon={<Wallet className="size-4" />}
                placeholder="0"
                disabled={isPending}
                requiredField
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
            Record
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}
