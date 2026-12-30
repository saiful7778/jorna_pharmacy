import { addMonths, differenceInCalendarDays } from "date-fns";

/** Number of months before expiry that an alert is raised. */
export const EXPIRY_ALERT_MONTHS = 4;

export type ExpiryState = "none" | "expired" | "expiringSoon" | "ok";

/** The last date that still counts as "expiring soon" for the given reference. */
export function getExpiryAlertThreshold(now: Date = new Date()): Date {
  return addMonths(now, EXPIRY_ALERT_MONTHS);
}

/**
 * Classify an expiry date relative to `now`.
 * A missing date means the batch never expires, so it never alerts.
 */
export function getExpiryState(
  expiryDate: Date | null | undefined,
  now: Date = new Date()
): ExpiryState {
  if (!expiryDate) return "none";

  const daysLeft = differenceInCalendarDays(expiryDate, now);

  if (daysLeft < 0) return "expired";
  if (daysLeft <= differenceInCalendarDays(getExpiryAlertThreshold(now), now)) {
    return "expiringSoon";
  }

  return "ok";
}

/**
 * Short human countdown such as `Expired`, `Today`, `10d`, or `2m 13d`.
 * Months are 30 days for display purposes.
 */
export function formatExpiryCountdown(
  expiryDate: Date | null | undefined,
  now: Date = new Date()
): string {
  if (!expiryDate) return "No expiry";

  const daysLeft = differenceInCalendarDays(expiryDate, now);

  if (daysLeft < 0) return "Expired";
  if (daysLeft === 0) return "Today";
  if (daysLeft < 30) return `${daysLeft}d`;

  const months = Math.floor(daysLeft / 30);
  const days = daysLeft % 30;

  return days === 0 ? `${months}m` : `${months}m ${days}d`;
}
