import { Status } from "#/components/ui/status";

import { formatExpiryCountdown, getExpiryState } from "../medicine.expiry";

/**
 * Expiry signal for the batch that would be sold first.
 *
 * Silent while the batch is further out than the alert window, so a healthy
 * medicine never draws the eye. `Expired` wins over everything else.
 */
export function MedicineExpiryBadge({
  expiryDate,
  now,
}: {
  expiryDate: Date | null | undefined;
  now?: Date;
}) {
  const state = getExpiryState(expiryDate, now);

  if (state === "none") {
    return (
      <Status variant="default">
        <span>No expiry</span>
      </Status>
    );
  }

  if (state === "expired") {
    return (
      <Status variant="error">
        <span>Expired</span>
      </Status>
    );
  }

  if (state === "expiringSoon") {
    return (
      <Status variant="warning">
        <span>{formatExpiryCountdown(expiryDate, now)} left</span>
      </Status>
    );
  }

  return null;
}
