import { MONTH_NAMES, monthOf } from '../text/dates.ts'
import type { Wrapped } from './format.ts'

export interface MonthCount {
  name: string
  count: number
}

/** How many competitions started in each month, the empty ones included. */
export function competitionsPerMonth(competitions: Wrapped['competitions']): MonthCount[] {
  return MONTH_NAMES.map((name, month) => ({
    name,
    count: competitions.filter(({ start }) => monthOf(start) === month).length,
  }))
}
