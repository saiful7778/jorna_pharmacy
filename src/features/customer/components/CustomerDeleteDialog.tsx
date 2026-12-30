import { Atom, useAtom } from "@effect-atom/atom-react";

import { DeleteDialog } from "#/components/DeleteDialog";

import { useDeleteCustomer } from "../api/customerDelete.api.hook";

// eslint-disable-next-line react-refresh/only-export-components
export const openCustomerDeleteDialog = Atom.family((_customerId: string) =>
  Atom.make(false)
);

export function CustomerDeleteDialog({
  customerId,
  onSuccess,
}: {
  customerId: string;
  onSuccess?: () => void;
}) {
  const [open, setOpen] = useAtom(openCustomerDeleteDialog(customerId));
  const { mutate, isPending } = useDeleteCustomer({
    onSuccess: () => {
      setOpen(false);
      onSuccess?.();
    },
  });

  return (
    <DeleteDialog
      openDialog={open}
      setOpenDialog={setOpen}
      isDeleteing={isPending}
      mode="soft"
      onDelete={() => mutate({ customerId })}
    />
  );
}
