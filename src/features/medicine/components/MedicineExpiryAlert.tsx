import { AlertTriangle, CalendarClock } from "lucide-react";

import { Button } from "#/components/ui/button";

import { EXPIRY_ALERT_MONTHS } from "../medicine.expiry";

/**
 * Banner for medicines whose nearest expiry is inside the alert window.
 *
 * Renders nothing when there is nothing to warn about, so the list page keeps
 * its normal quiet layout.
 */
export function MedicineExpiryAlert({
  expiringSoonCount,
  expiredCount,
  onShowExpiringSoon,
}: {
  expiringSoonCount: number;
  expiredCount: number;
  onShowExpiringSoon: () => void;
}) {
  if (expiringSoonCount === 0 && expiredCount === 0) {
    return null;
  }

  return (
    <div
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-sm text-orange-700 dark:text-orange-300"
    >
      <AlertTriangle aria-hidden className="size-4 shrink-0" />
      {expiringSoonCount > 0 && (
        <span>
          {expiringSoonCount}{" "}
          {expiringSoonCount === 1 ? "medicine expires" : "medicines expire"}{" "}
          within {EXPIRY_ALERT_MONTHS} months
        </span>
      )}
      {expiredCount > 0 && <span>{expiredCount} already expired</span>}
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="ms-auto"
        onClick={onShowExpiringSoon}
      >
        <CalendarClock />
        <span>Show expiring medicines</span>
      </Button>
    </div>
  );
}
