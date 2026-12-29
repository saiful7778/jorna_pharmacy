import { os } from "@orpc/server";
import z from "zod";

import { getApiMessages } from "#/constant/apiMessage";
import type { ORPCContext } from "#/types/orpc.types";

export const baseOs = os.$context<ORPCContext>().errors({
  UNAUTHORIZED: {
    status: 401,
    success: false,
    message: getApiMessages().GENERAL.UNAUTHORIZED,
  },
  FORBIDDEN: {
    status: 403,
    success: false,
    message: getApiMessages().GENERAL.FORBIDDEN,
  },
  BAD_REQUEST: {
    status: 400,
    success: false,
    message: getApiMessages().GENERAL.BAD_REQUEST,
  },
  TOO_MANY_REQUESTS: {
    status: 429,
    success: false,
    message: getApiMessages().GENERAL.TOO_MANY_REQUESTS,
  },
  INPUT_VALIDATION_FAILED: {
    status: 422,
    success: false,
    message: getApiMessages().GENERAL.INPUT_VALIDATION_FAILED,
    data: z.object({
      formErrors: z.array(z.string()),
      fieldErrors: z.record(z.string(), z.array(z.string()).optional()),
    }),
  },
});
