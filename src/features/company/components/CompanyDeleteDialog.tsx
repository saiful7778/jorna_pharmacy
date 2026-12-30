import { Atom, useAtom } from "@effect-atom/atom-react";

import { DeleteDialog } from "#/components/DeleteDialog";

import { useCompanyDelete } from "../api/companyDelete.api.hook";

// eslint-disable-next-line react-refresh/only-export-components
export const openCompanyDeleteDialog = Atom.family((_companyId: string) =>
  Atom.make(false)
);

export function CompanyDeleteDialog({
  companyId,
  onSuccess,
}: {
  companyId: string;
  onSuccess?: () => void;
}) {
  const [open, setOpen] = useAtom(openCompanyDeleteDialog(companyId));
  const { mutate, isPending } = useCompanyDelete({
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
      onDelete={() => mutate({ companyId })}
    />
  );
}
