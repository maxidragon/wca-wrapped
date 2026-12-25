import { formatResult, resultName } from '../../text/result.ts'
import { noun } from '../../text/words.ts'
import type { Wrapped } from '../../wrapped/format.ts'
import { firstResults, improvements } from '../../wrapped/improvements.ts'
import { drawRows, drawTimer, type Row } from '../paint.ts'
import type { Card } from './card.ts'

const MOST_ROWS = 6
/** The personal records, and what they were before. */
export const recordsCard: Card = {
  name: 'PRs',
  fits: (wrapped) => rowsOf(wrapped).length > 0,
  draw: (context, wrapped, { color }) => {
    const { person, year, records } = wrapped
    drawRows(context, color, { name: person.name, title: `${year} in PRs`, rows: rowsOf(wrapped) })
    const label = noun(records.count, 'personal record')
    drawTimer(context, { value: String(records.count), label })
  },
}

function rowsOf(wrapped: Wrapped): Row[] {
  const improved = improvements(wrapped)
  // A year in which every result is the first has nothing to compare them with.
  const results = improved.length > 0 ? improved : firstResults(wrapped)
  return results.slice(0, MOST_ROWS).map(({ event, type, before, now }) => ({
    name: resultName(event, type),
    note: before === null ? null : `was ${formatResult(event, type, before)}`,
    value: formatResult(event, type, now),
  }))
}
