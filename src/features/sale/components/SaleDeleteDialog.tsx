import { Atom, useAtom } from "@effect-atom/atom-react";

import { DeleteDialog } from "#/components/DeleteDialog";

import { useDeleteSale } from "../api/sale.api.hook";

// eslint-disable-next-line react-refresh/only-export-components
export const openSaleDeleteDialog = Atom.family((_saleId: string) =>
  Atom.make(false)
);

export function SaleDeleteDialog({
  saleId,
  onSuccess,
}: {
  saleId: string;
  onSuccess?: () => void;
}) {
  const [open, setOpen] = useAtom(openSaleDeleteDialog(saleId));
  const { mutate, isPending } = useDeleteSale({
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
      onDelete={() => mutate({ saleId })}
    />
  );
}
