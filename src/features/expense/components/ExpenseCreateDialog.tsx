import { Atom, useAtom, useAtomSet } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Wallet } from "lucide-react";
import { useForm } from "react-hook-form";

import { InputAddonField } from "#/components/form-fields/InputAddonField";
import { SelectField } from "#/components/form-fields/SelectField";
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

import { useExpenseCreate } from "../api/expense.api.hook";
import { expenseCategoryOptions, expenseCreateSchema } from "../expense.schema";
import type {
  ExpenseCreateInputType,
  ExpenseCreateType,
} from "../expense.schema";

// eslint-disable-next-line react-refresh/only-export-components
export const openExpenseCreateDialog = Atom.make(false).pipe(Atom.keepAlive);

const getFormInitialValue = (): ExpenseCreateInputType => ({
  category: "other",
  amount: "",
  note: "",
});

export function ExpenseCreateButton() {
  const setOpen = useAtomSet(openExpenseCreateDialog);

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus />
        <span>New expense</span>
      </Button>
      <ExpenseCreateDialog />
    </>
  );
}

export function ExpenseCreateDialog() {
  const [open, setOpen] = useAtom(openExpenseCreateDialog);

  const form = useForm<ExpenseCreateInputType, unknown, ExpenseCreateType>({
    resolver: zodResolver(expenseCreateSchema),
    defaultValues: getFormInitialValue(),
  });

  const { mutate, isPending } = useExpenseCreate<keyof ExpenseCreateType>({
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

  const formId = "expense_create_form";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>New expense</DialogTitle>
          <DialogDescription>
            Record a shop expense such as a bill, packing or snacks
          </DialogDescription>
        </DialogStickyHeader>

        <DialogResponsiveBody>
          <form id={formId} onSubmit={handleSubmit}>
            <FieldGroup>
              <SelectField
                control={form.control}
                name="category"
                label="Category"
                options={expenseCategoryOptions}
                disabled={isPending}
                requiredField
              />
              <InputAddonField
                control={form.control}
                name="amount"
                label="Amount"
                type="number"
                inputMode="decimal"
                min={0}
                step="0.01"
                firstAddon={<Wallet className="size-4" />}
                placeholder="0"
                disabled={isPending}
                requiredField
              />
              <TextareaField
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
            Record
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}
