/** Formats a number using the default en-US locale. */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}
