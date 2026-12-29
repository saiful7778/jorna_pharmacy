import type { ComponentPropsWithoutRef } from "react";

import { formatDateTz, getRelativeTime } from "#/utils/formatDate";
import { useAuthStore } from "#/zustand/auth/AuthStoreContext";

type DateValue = Date | string | number;

interface BaseCellProps {
  value: DateValue;
}

type TimeElementProps = Omit<
  ComponentPropsWithoutRef<"time">,
  "children" | "dateTime" | keyof BaseCellProps
>;

/** Normalize a Date | string | number into a Date, or null if invalid. */
function toDate(value: DateValue): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Shared <time> wrapper: normalizes the value, computes the machine-readable
 * dateTime attribute, and renders children. Falls back to an em dash for
 * invalid dates.
 */
function TimeCell({
  value,
  children,
  ...props
}: BaseCellProps &
  TimeElementProps & {
    children: (date: Date) => React.ReactNode;
  }) {
  const date = toDate(value);

  if (!date) {
    return <time {...props}>—</time>;
  }

  return (
    <time dateTime={date.toISOString()} {...props}>
      {children(date)}
    </time>
  );
}

interface FormatDateCellProps extends BaseCellProps {
  format: string;
  options?: Parameters<typeof formatDateTz>[3];
}

export function FormatDateCell({
  value,
  format,
  options,
  ...props
}: FormatDateCellProps & TimeElementProps) {
  const timezone = useAuthStore((s) => s.user.timezone);

  return (
    <TimeCell value={value} {...props}>
      {(date) => formatDateTz(date, format, timezone, options)}
    </TimeCell>
  );
}

interface RelativeTimeCellProps extends BaseCellProps {}

export function RelativeTimeCell({
  value,
  ...props
}: RelativeTimeCellProps & TimeElementProps) {
  const timezone = useAuthStore((s) => s.user.timezone);

  return (
    <TimeCell value={value} {...props}>
      {(date) => getRelativeTime(date, timezone)}
    </TimeCell>
  );
}
