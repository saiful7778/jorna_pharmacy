import { getRequestId } from "#/lib/request-context";

import type { LogContext } from "./logger";

export const REDACTED = "[REDACTED]";

const SENSITIVE_KEY =
  /(authorization|cookie|password|secret|token|api[-_]?key|dsn|headers|body|session|stack)|(^|[_-])(email|phone|name|address|to|from|subject|text|html|user)([_-]|$)/i;
const EMAIL_PATTERN = /[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g;
const BEARER_PATTERN = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const URL_CREDENTIALS_PATTERN = /(https?:\/\/)[^/\s:@]+:[^/\s@]+@/gi;
const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g;
const KEY_VALUE_SECRET_PATTERN = /\b(token|secret|password|key)=([^&\s]+)/gi;

function sanitizeString(value: string): string {
  return value
    .replace(URL_CREDENTIALS_PATTERN, "$1[REDACTED]@")
    .replace(BEARER_PATTERN, "$1 [REDACTED]")
    .replace(JWT_PATTERN, REDACTED)
    .replace(EMAIL_PATTERN, "[REDACTED_EMAIL]")
    .replace(KEY_VALUE_SECRET_PATTERN, "$1=[REDACTED]")
    .slice(0, 500);
}

export function sanitizeLogValue(value: unknown, depth = 0): unknown {
  if (typeof value === "string") return sanitizeString(value);
  if (
    value === null ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (typeof value === "bigint") return value.toString();
  if (value === undefined || typeof value === "function") return undefined;
  if (depth >= 2) return "[truncated]";
  if (Array.isArray(value)) {
    return value.slice(0, 20).map((item) => sanitizeLogValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value).slice(0, 20)) {
      if (SENSITIVE_KEY.test(key)) {
        result[key] = REDACTED;
        continue;
      }
      const sanitized = sanitizeLogValue(nested, depth + 1);
      if (sanitized !== undefined) result[key] = sanitized;
    }
    return result;
  }
  return undefined;
}

export function serializeError(error: unknown): {
  errorName: string;
  errorMessage: string;
} {
  if (error instanceof Error) {
    return {
      errorName: sanitizeString(error.name || "Error"),
      errorMessage: sanitizeString(error.message),
    };
  }

  return {
    errorName: "UnknownError",
    errorMessage: sanitizeString(String(error)),
  };
}

export function buildLogFields(
  context: LogContext | undefined
): Record<string, unknown> {
  const fields: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(context ?? {})) {
    if (key === "error" || key === "err") {
      Object.assign(fields, serializeError(value));
      continue;
    }

    if (SENSITIVE_KEY.test(key)) {
      fields[key] = REDACTED;
      continue;
    }

    const sanitized = sanitizeLogValue(value);
    if (sanitized !== undefined) fields[key] = sanitized;
  }

  if (fields.requestId === undefined) {
    const requestId = getRequestId();
    if (requestId) fields.requestId = requestId;
  }

  return fields;
}

export function parseLogLine(
  line: string
): Record<string, unknown> | undefined {
  try {
    const parsed: unknown = JSON.parse(line);
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : undefined;
  } catch {
    return undefined;
  }
}
