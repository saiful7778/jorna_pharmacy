import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { formatOrpcError } from "#/oRPC/formatOrpcError";
import { orpcTQClient } from "#/oRPC/orpc";
import type { IApiHookInput } from "#/types/orpc.types";

function invalidateMedicineLists(
  queryClient: ReturnType<typeof useQueryClient>
) {
  return Promise.all([
    queryClient.invalidateQueries({
      queryKey: orpcTQClient.medicine.list.queryKey({ input: {} }),
      exact: false,
    }),
    queryClient.invalidateQueries({
      queryKey: orpcTQClient.medicine.listForSearch.queryKey({ input: {} }),
      exact: false,
    }),
    queryClient.invalidateQueries({
      queryKey: orpcTQClient.medicine.stats.queryKey({ input: {} }),
      exact: false,
    }),
  ]);
}

export function useMedicineCreate<TFieldNames>({
  onRequestStart,
  onRequestEnd,
  onSuccess,
  onError,
  onValidationErrors,
}: IApiHookInput<TFieldNames>) {
  const toastId = "medicine_create_toast_message";
  const queryClient = useQueryClient();

  return useMutation(
    orpcTQClient.medicine.create.mutationOptions({
      onMutate: () => {
        toast.loading("Creating...", { id: toastId });
        onRequestStart?.();
      },
      onSuccess: async ({ message }) => {
        toast.success(message, { id: toastId });
        await invalidateMedicineLists(queryClient);
        onSuccess?.(message);
      },
      onError: (error) => {
        const { message, type, fieldErrors } =
          formatOrpcError<TFieldNames>(error);
        if (type === "validation" && fieldErrors) {
          onValidationErrors?.(fieldErrors);
        }
        toast.error(message, { id: toastId });
        onError?.(message);
      },
      onSettled: () => {
        onRequestEnd?.();
      },
    })
  );
}

export function useMedicineUpdate<TFieldNames>({
  onRequestStart,
  onRequestEnd,
  onSuccess,
  onError,
  onValidationErrors,
}: IApiHookInput<TFieldNames>) {
  const toastId = "medicine_update_toast_message";
  const queryClient = useQueryClient();

  return useMutation(
    orpcTQClient.medicine.update.mutationOptions({
      onMutate: () => {
        toast.loading("Updating...", { id: toastId });
        onRequestStart?.();
      },
      onSuccess: async ({ message }) => {
        toast.success(message, { id: toastId });
        await invalidateMedicineLists(queryClient);
        onSuccess?.(message);
      },
      onError: (error) => {
        const { message, type, fieldErrors } =
          formatOrpcError<TFieldNames>(error);
        if (type === "validation" && fieldErrors) {
          onValidationErrors?.(fieldErrors);
        }
        toast.error(message, { id: toastId });
        onError?.(message);
      },
      onSettled: () => {
        onRequestEnd?.();
      },
    })
  );
}
