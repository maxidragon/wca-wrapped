import { shortEventName } from '../../text/events.ts'
import { formatTime } from '../../text/result.ts'
import { noun, number } from '../../text/words.ts'
import { countriesVisited, newCountries } from '../../wrapped/countries.ts'
import type { Wrapped } from '../../wrapped/format.ts'
import { drawHeader, drawStats, drawTimer, EDGE, GAP, statRow, statRows, TIMER, type Stat } from '../paint.ts'
import type { Card } from './card.ts'

const LEAST_HEADER = 590

/** The whole year in numbers. */
export const yearCard: Card = {
  name: 'Year',
  fits: () => true,
  draw: (context, wrapped, { color }) => {
    const stats = shownStats(wrapped)
    const bottom = TIMER.top - GAP
    const row = statRow(stats, bottom - EDGE - LEAST_HEADER)
    const top = bottom - statRows(stats) * (row + GAP) + GAP
    drawHeader(context, color, {
      name: wrapped.person.name,
      title: String(wrapped.year),
      height: top - GAP - EDGE,
    })
    drawStats(context, stats, color, { top, row })
    drawTimer(context, headline(wrapped))
  },
}

/** What there was in the year, without what there was none of. */
function shownStats(wrapped: Wrapped): Stat[] {
  const { competitions, totals, records } = wrapped
  const countries = countriesVisited(competitions).length
  const fresh = newCountries(wrapped).length
  return [
    { count: competitions.length, name: noun(competitions.length, 'competition') },
    { count: totals.solves, name: noun(totals.solves, 'solve') },
    { count: records.count, name: noun(records.count, 'personal record') },
    { count: totals.podiums, name: noun(totals.podiums, 'podium') },
    // Everybody has been to one.
    { count: countries > 1 ? countries : 0, name: 'countries' },
    { count: fresh, name: fresh === 1 ? 'new country' : 'new countries' },
  ]
    .filter(({ count }) => count > 0)
    .map(({ count, name }) => ({ value: number(count), name }))
}

function headline({ best, competitions }: Wrapped): { value: string; label: string } {
  // A year of failed attempts, or of Fewest Moves alone, has no time to show.
  if (!best) {
    const count = competitions.length
    return { value: String(count), label: noun(count, 'competition') }
  }
  const { city } = competitions[best.competition]
  return { value: formatTime(best.value), label: `best ${shortEventName(best.event)} single, ${city}` }
}
