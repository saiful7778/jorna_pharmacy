import { Atom, useAtom } from "@effect-atom/atom-react";

import { DeleteDialog } from "#/components/DeleteDialog";

import { useDeletePurchase } from "../api/purchaseDelete.api.hook";

// eslint-disable-next-line react-refresh/only-export-components
export const openPurchaseDeleteDialog = Atom.family((_purchaseId: string) =>
  Atom.make(false)
);

export function PurchaseDeleteDialog({
  purchaseId,
  onSuccess,
}: {
  purchaseId: string;
  onSuccess?: () => void;
}) {
  const [open, setOpen] = useAtom(openPurchaseDeleteDialog(purchaseId));
  const { mutate, isPending } = useDeletePurchase({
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
      onDelete={() => mutate({ purchaseId })}
    />
  );
}
