import { Atom, useAtom } from "@effect-atom/atom-react";

import { DeleteDialog } from "#/components/DeleteDialog";

import { useExpenseDelete } from "../api/expense.api.hook";

// eslint-disable-next-line react-refresh/only-export-components
export const openExpenseDeleteDialog = Atom.family((_expenseId: string) =>
  Atom.make(false)
);

export function ExpenseDeleteDialog({ expenseId }: { expenseId: string }) {
  const [open, setOpen] = useAtom(openExpenseDeleteDialog(expenseId));
  const { mutate, isPending } = useExpenseDelete({
    onSuccess: () => {
      setOpen(false);
    },
  });

  return (
    <DeleteDialog
      openDialog={open}
      setOpenDialog={setOpen}
      isDeleteing={isPending}
      mode="soft"
      onDelete={() => mutate({ expenseId })}
    />
  );
}
