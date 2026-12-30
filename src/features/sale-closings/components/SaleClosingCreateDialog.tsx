import { useEffect } from "react";

import { Atom, useAtom, useAtomSet } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useForm } from "react-hook-form";

import { InputField } from "#/components/form-fields/InputField";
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
import { orpcTQClient } from "#/oRPC/orpc";

import { useSaleClosingCreate } from "../api/saleClosing.api.hook";
import { saleClosingCreateSchema } from "../saleClosing.schema";
import type {
  SaleClosingCreateInputType,
  SaleClosingCreateType,
} from "../saleClosing.schema";

const openSaleClosingCreateDialog = Atom.make(false).pipe(Atom.keepAlive);

const getFormInitialValue = (): SaleClosingCreateInputType => ({
  totalSales: "",
  totalSalary: "",
  totalExpenses: "0",
  countedCash: "",
  note: "",
});

export function SaleClosingCreateButton() {
  const setOpen = useAtomSet(openSaleClosingCreateDialog);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        <span>New closing</span>
      </Button>
      <SaleClosingCreateDialog />
    </>
  );
}

function SaleClosingCreateDialog() {
  const [open, setOpen] = useAtom(openSaleClosingCreateDialog);

  const form = useForm<
    SaleClosingCreateInputType,
    unknown,
    SaleClosingCreateType
  >({
    resolver: zodResolver(saleClosingCreateSchema),
    defaultValues: getFormInitialValue(),
  });

  const { data: preview, isLoading: isPreviewLoading } = useQuery(
    orpcTQClient.saleClosing.preview.queryOptions({
      enabled: open,
      select: (result) => result.data,
    })
  );

  useEffect(() => {
    if (!open || !preview || form.formState.isDirty) return;

    form.reset({
      totalSales: String(preview.totalSales),
      totalSalary: "",
      totalExpenses: String(preview.totalExpenses),
      countedCash: "",
      note: "",
    });
  }, [form, open, preview]);

  const { mutate, isPending } = useSaleClosingCreate<
    keyof SaleClosingCreateType
  >({
    onSuccess: () => {
      form.reset(getFormInitialValue());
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

  const handleOpenChange = (nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      form.reset(getFormInitialValue());
    }
  };

  const formId = "sale_closing_create_form";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>New sale closing</DialogTitle>
          <DialogDescription>
            Close today&apos;s sales. Only one closing can be created per day.
          </DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              <InputField
                control={form.control}
                name="totalSales"
                label="Total sales"
                placeholder="Total sales amount"
                description="Recorded sales since the last closing. Increase it to add a walk-in sale."
                type="number"
                min={0}
                inputMode="decimal"
                disabled={isPending || isPreviewLoading}
                requiredField
              />
              <InputField
                control={form.control}
                name="totalSalary"
                label="Total salary"
                placeholder="Total salary amount"
                type="number"
                min={0}
                inputMode="decimal"
                disabled={isPending}
                requiredField
              />
              <InputField
                control={form.control}
                name="totalExpenses"
                label="Total expenses"
                placeholder="Total expenses amount"
                description="Expenses recorded since the last closing. Increase it to add an untracked expense."
                type="number"
                min={0}
                inputMode="decimal"
                disabled={isPending || isPreviewLoading}
              />
              <InputField
                control={form.control}
                name="countedCash"
                label="Counted cash"
                placeholder="Optional physical cash count"
                type="number"
                min={0}
                inputMode="decimal"
                disabled={isPending}
              />
              <InputField
                control={form.control}
                name="note"
                label="Note"
                placeholder="Optional note"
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
            Create
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}
