/**
 * The years on offer, newest first, and the first is the one that opens. A new one is added by
 * hand, once wca_db has computed it.
 */
export const YEARS = [2026, 2025, 2024]

/** "this year" for the latest one, also in the January after it, and "that year" for the others. */
export function thisYear(year: number): string {
  return year === YEARS[0] ? 'this year' : 'that year'
}
