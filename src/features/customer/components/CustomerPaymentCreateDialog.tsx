import { useEffect } from "react";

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
import { SaleSelectorField } from "#/features/sale/components/SaleSelectorField";

import { useCreateCustomerPayment } from "../api/customerPayment.api.hook";
import { customerPaymentCreateSchema } from "../customer.schema";
import type {
  CustomerPaymentCreateInputType,
  CustomerPaymentCreateType,
} from "../customer.schema";
import { CustomerSelectorField } from "./CustomerSelectorField";

// eslint-disable-next-line react-refresh/only-export-components
export const openCustomerPaymentCreateDialog = Atom.family(
  (_dialogKey: string) => Atom.make(false)
);

export function CustomerPaymentCreateDialog({
  customerId,
  saleId,
  dialogKey: dialogKeyProp,
}: {
  customerId?: string;
  saleId?: string;
  dialogKey?: string;
}) {
  const dialogKey = dialogKeyProp ?? saleId ?? customerId ?? "default";
  const [open, setOpen] = useAtom(openCustomerPaymentCreateDialog(dialogKey));

  const form = useForm<
    CustomerPaymentCreateInputType,
    any,
    CustomerPaymentCreateType
  >({
    resolver: zodResolver(customerPaymentCreateSchema),
    defaultValues: {
      customerId: customerId ?? "",
      saleId: saleId ?? "",
      amount: "",
      note: "",
    },
  });

  const { reset, setValue } = form;

  useEffect(() => {
    if (!open) return;

    if (customerId) {
      setValue("customerId", customerId);
    }
    if (saleId) {
      setValue("saleId", saleId);
    }

    return () => {
      reset({
        customerId: undefined,
        saleId: undefined,
        amount: "",
        note: "",
      });
    };
  }, [open, reset, customerId, saleId, setValue]);

  const formCustomerId = useWatch({
    control: form.control,
    name: "customerId",
    defaultValue: customerId,
  });

  const { mutate, isPending } = useCreateCustomerPayment<
    keyof CustomerPaymentCreateType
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

  const formId = "customer_payment_create_form";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>New payment</DialogTitle>
          <DialogDescription>
            Record a payment received from this customer
          </DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              {!customerId && (
                <CustomerSelectorField
                  control={form.control}
                  name="customerId"
                  label="Customer"
                  requiredField
                  disabled={isPending}
                />
              )}
              {!saleId && (
                <SaleSelectorField
                  control={form.control}
                  name="saleId"
                  customerId={formCustomerId}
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
