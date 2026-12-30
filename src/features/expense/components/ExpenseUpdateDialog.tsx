import { Atom, useAtom } from "@effect-atom/atom-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Wallet } from "lucide-react";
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

import { useExpenseUpdate } from "../api/expense.api.hook";
import type { ListExpenseContractType } from "../api/expense.contract";
import { expenseCategoryOptions, expenseUpdateSchema } from "../expense.schema";
import type {
  ExpenseUpdateInputType,
  ExpenseUpdateType,
} from "../expense.schema";

// eslint-disable-next-line react-refresh/only-export-components
export const openExpenseUpdateDialog = Atom.family((_expenseId: string) =>
  Atom.make(false)
);

export function ExpenseUpdateDialog({
  expenseId,
  expenseData,
}: {
  expenseId: string;
  expenseData: ListExpenseContractType["output"]["data"]["data"][number];
}) {
  const [open, setOpen] = useAtom(openExpenseUpdateDialog(expenseId));
  const form = useForm<ExpenseUpdateInputType, unknown, ExpenseUpdateType>({
    resolver: zodResolver(expenseUpdateSchema),
    values: {
      expenseId,
      category: expenseData.category,
      amount: String(expenseData.amount),
      note: expenseData.note ?? "",
    },
  });

  const { mutate, isPending } = useExpenseUpdate<keyof ExpenseUpdateType>({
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
    mutate({ ...values, expenseId });
  });

  const formId = "expense_update_form";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogResponsiveContent className="max-w-full rounded-none sm:max-w-2xl sm:rounded-lg">
        <DialogStickyHeader>
          <DialogTitle>Update expense</DialogTitle>
          <DialogDescription>
            Update the category, amount or note for this expense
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
            Update
          </ButtonSpinner>
        </DialogStickyFooter>
      </DialogResponsiveContent>
    </Dialog>
  );
}
