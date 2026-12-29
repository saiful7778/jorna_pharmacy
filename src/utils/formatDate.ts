import { TZDate } from "@date-fns/tz";
import { formatDate, formatDistanceToNowStrict } from "date-fns";
import type { FormatOptions } from "date-fns";
import { enUS } from "date-fns/locale";

const DEFAULT_TIMEZONE = "Asia/Dhaka";

/** Input accepted by the formatter. */
type DateInput = Date | string | number;

/**
 * Normalize a date input into a TZDate in the resolved timezone.
 * Falls back to DEFAULT_TIMEZONE when `timezone` is falsy.
 * @throws RangeError if the input cannot be parsed into a valid date.
 */
function toTZDate(dateValue: DateInput, timezone?: string | null): TZDate {
  const resolvedTz = timezone || DEFAULT_TIMEZONE;
  const date = dateValue instanceof Date ? dateValue : new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    throw new RangeError(
      `Invalid date input: ${String(dateValue)} (timezone: ${resolvedTz})`
    );
  }

  return new TZDate(date, resolvedTz);
}

/**
 * Formats a date value in a specific timezone.
 * @param dateValue - Date, ISO string, or Unix timestamp (ms)
 * @param formatStr - date-fns format pattern (e.g., "PPP p")
 * @param timezone  - IANA timezone identifier; falsy values fall back to DEFAULT_TIMEZONE
 * @param options   - Optional date-fns options
 */
export function formatDateTz(
  dateValue: DateInput,
  formatStr: string,
  timezone?: string | null,
  options?: FormatOptions
): string {
  if (!formatStr) {
    throw new RangeError(
      "formatDateTz: formatStr is required and cannot be empty."
    );
  }

  return formatDate(toTZDate(dateValue, timezone), formatStr, {
    locale: enUS,
    ...options,
  });
}

/**
 * Returns a human-readable relative time string (e.g., "2 hours ago")
 * for the given date, computed in the specified timezone.
 * @param dateValue - Date, ISO string, or Unix timestamp (ms)
 * @param timezone  - IANA timezone identifier; falsy values fall back to DEFAULT_TIMEZONE
 */
export function getRelativeTime(
  dateValue: DateInput,
  timezone?: string | null
): string {
  return formatDistanceToNowStrict(toTZDate(dateValue, timezone), {
    locale: enUS,
    addSuffix: true,
  });
}
