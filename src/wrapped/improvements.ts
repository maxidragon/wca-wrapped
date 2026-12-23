import type { ResultType } from '../text/result.ts'
import type { Wrapped } from './format.ts'

export interface Improvement {
  event: string
  type: ResultType
  before: number
  now: number
  /** The round time `now` was the first to be under. */
  barrier: number | null
}

/**
 * The better of the single and the average of each event that got faster this year, the largest
 * share of the old result first. A record that was only equalled is no improvement, and the code of
 * a Multi-Blind result has no share to take.
 */
export function improvements({ records }: Pick<Wrapped, 'records'>): Improvement[] {
  return records.events
    .filter(({ event }) => event !== '333mbf')
    .flatMap(({ event, single, average }) => {
      const both = [single && { ...single, type: 'single' as const }, average && { ...average, type: 'average' as const }]
      const faster = both
        .flatMap((record) =>
          record && record.before !== null && record.now < record.before
            ? [{ event, type: record.type, before: record.before, now: record.now, barrier: record.barrier }]
            : [],
        )
        .sort(byShare)
      return faster.slice(0, 1)
    })
    .sort(byShare)
}

function byShare(a: Improvement, b: Improvement): number {
  return a.now / a.before - b.now / b.before
}
