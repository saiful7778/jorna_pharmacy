import type { EmailStatusEnumType } from "#/db/schemas/enums/zod-db-enums";

/**
 * Ordering of email statuses.
 *
 * A transition is applied only when it targets a higher rank, so a retried
 * queue job cannot move a mail backwards.
 */
export const EMAIL_STATUS_RANK: Record<EmailStatusEnumType, number> = {
  draft: 0,
  queued: 1,
  sent: 2,
  delivery_delayed: 3,
  delivered: 4,
  received: 4,
  bounced: 5,
  complained: 5,
  suppressed: 5,
  failed: 5,
};

/** Statuses at or beyond `status`, i.e. the ones it must not overwrite. */
export function statusesAtOrAbove(
  status: EmailStatusEnumType
): Array<EmailStatusEnumType> {
  const rank = EMAIL_STATUS_RANK[status];

  return (Object.keys(EMAIL_STATUS_RANK) as Array<EmailStatusEnumType>).filter(
    (candidate) => EMAIL_STATUS_RANK[candidate] >= rank
  );
}

export function isStatusAdvance(
  from: EmailStatusEnumType,
  to: EmailStatusEnumType
): boolean {
  return EMAIL_STATUS_RANK[to] > EMAIL_STATUS_RANK[from];
}
