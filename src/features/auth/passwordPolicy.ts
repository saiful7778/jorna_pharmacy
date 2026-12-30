import { APIError } from "better-auth";

import { env } from "#/lib/env";
import { passwordField } from "#/lib/zod-schemas/baseZodSchema";

const passwordSchema = passwordField({
  fieldName: "password",
  restrict: env.VITE_ENVIRONMENT === "production",
});

const PASSWORD_SETTING_PATHS = [
  "/sign-up",
  "/reset-password",
  "/change-password",
  "/set-password",
];

export function shouldEnforcePasswordPolicy(path: string) {
  return PASSWORD_SETTING_PATHS.some((prefix) => path.startsWith(prefix));
}

export function assertPasswordPolicy(value: unknown) {
  const result = passwordSchema.safeParse(value);

  if (!result.success) {
    throw new APIError("BAD_REQUEST", {
      message: result.error.issues[0]?.message ?? "Invalid password",
    });
  }
}
