import { TZDate } from "@date-fns/tz";

const DEFAULT_TIMEZONE = "Asia/Dhaka";

export function getStartOfToday(now = new Date(), timezone?: string | null) {
  const tz = timezone || DEFAULT_TIMEZONE;
  const local = new TZDate(now, tz);
  return new TZDate(local.getFullYear(), local.getMonth(), local.getDate(), tz);
}
