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

export interface FirstResult extends Pick<Improvement, 'event' | 'type' | 'now'> {
  before: null
}

/** The singles of the events that the person had no result in before. */
export function firstResults({ records }: Pick<Wrapped, 'records'>): FirstResult[] {
  return records.events.flatMap(({ event, single }) =>
    single?.before === null ? [{ event, type: 'single', before: null, now: single.now }] : [],
  )
}

function byShare(a: Improvement, b: Improvement): number {
  return a.now / a.before - b.now / b.before
}

/** The single to open with: of the event solved most, or of the one that got the most faster. */
export function openingSingle({ best, records }: Wrapped): Improvement | null {
  const singles = improvements({ records: withoutAverages(records) })
  return singles.find(({ event }) => event === best?.event) ?? singles.at(0) ?? null
}

function withoutAverages(records: Wrapped['records']): Wrapped['records'] {
  return { ...records, events: records.events.map((event) => ({ ...event, average: null })) }
}

/** Whether the year's best solve is the one that the opening single became. */
export function isBestSolve(single: Improvement | null, { best }: Wrapped): boolean {
  return single !== null && single.event === best?.event && single.now === best.value
}
