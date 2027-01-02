import type {
  AnyContractRouter,
  InferContractRouterInputs,
  InferContractRouterOutputs,
} from "@orpc/contract";

import type { DatabaseType } from "#/db/clients/drizzle-client";
import type { AuthSession, AuthUser } from "#/features/auth/auth.server-config";
import type { MailService } from "#/mail/services/mail.service";

import type { PermissionType, RoleType } from "../types";

export interface ORPCContext {
  reqHeaders: Readonly<Headers>;
  db: DatabaseType;
  mail: MailService;
  user: AuthUser | null;
  session: AuthSession | null;
  permissions: Array<PermissionType>;
  roles: Array<RoleType>;
}

export type InferContractRouterType<T extends AnyContractRouter> = {
  input: InferContractRouterInputs<T>;
  output: InferContractRouterOutputs<T>;
};

export interface FieldError<TFieldNames> {
  fieldName: TFieldNames;
  message: string;
}

export interface IApiHookInput<TFieldNames = string> {
  onRequestStart?: () => void;
  onRequestEnd?: () => void;
  onSuccess?: (message: string) => void;
  onError?: (errorMessage: string) => void;
  onValidationErrors?: (fields: Array<FieldError<TFieldNames>>) => void;
}
