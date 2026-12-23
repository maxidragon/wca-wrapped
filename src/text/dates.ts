/** Dates of competitions have no time zone, so everything is read and written in UTC. */
const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' })

const FULL = format({ day: 'numeric', month: 'long', year: 'numeric' })
const DAY = format({ day: 'numeric', month: 'long' })
const MONTH_YEAR = format({ month: 'long', year: 'numeric' })
const MONTH = format({ month: 'long' })

/** "22 December 2026". */
export function fullDate(date: string): string {
  return FULL.format(new Date(date))
}

/** "3 May", for a day of the year the page is about. */
export function day(date: string): string {
  return DAY.format(new Date(date))
}

/** "September". */
export function month(date: string): string {
  return MONTH.format(new Date(date))
}

/** "January 2025". */
export function monthAndYear(date: string): string {
  return MONTH_YEAR.format(new Date(date))
}

/** From 0, like the months of a Date. */
export function monthOf(date: string): number {
  return new Date(date).getUTCMonth()
}

export const MONTH_NAMES: string[] = Array.from({ length: 12 }, (_, month) =>
  MONTH.format(Date.UTC(2026, month, 1)),
)
