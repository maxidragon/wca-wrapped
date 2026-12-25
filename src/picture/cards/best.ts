import type { FaceColor } from '../../page/Face.tsx'
import { averageName, shortEventName } from '../../text/events.ts'
import { placeOf } from '../../text/place.ts'
import { formatResult, formatTime, subLimit } from '../../text/result.ts'
import { countryInText, noun, number, ordinal } from '../../text/words.ts'
import type { Wrapped } from '../../wrapped/format.ts'
import {
  CAPITAL,
  drawDarkSticker,
  drawHeader,
  drawStats,
  drawSticker,
  drawTimer,
  EDGE,
  fittingSize,
  GAP,
  heavy,
  statRow,
  statRows,
  TIMER,
  WIDTH,
  type Context,
  type Stat,
} from '../paint.ts'
import type { Card } from './card.ts'

type Best = NonNullable<Wrapped['best']>

const BOTTOM = TIMER.top + TIMER.height
const LEAST_HEADER = 440
const DISPLAY = 380
const ATTEMPTS = { height: 170, inset: 20, largest: 100 }

/** The best solve of the year, and the round it was in. */
export const bestCard: Card = {
  name: 'Best',
  fits: ({ best }) => best !== null,
  draw: (context, wrapped, { color }) => {
    const { best, competitions, person, year } = wrapped
    if (!best) return
    const attempts = best.attempts.length > 1 ? ATTEMPTS.height + GAP : 0
    const stats = statsOf(best, wrapped)
    const row = statRow(stats, BOTTOM - EDGE - LEAST_HEADER - GAP - DISPLAY - attempts)
    const statsTop = BOTTOM - statRows(stats) * (row + GAP) + GAP
    const displayTop = statsTop - GAP - attempts - DISPLAY
    drawHeader(context, color, {
      name: person.name,
      title: `Best of ${year}`,
      height: displayTop - GAP - EDGE,
    })
    drawTimer(context, {
      value: formatTime(best.value),
      label: `${shortEventName(best.event)} single, ${placeOf(competitions[best.competition])}`,
      top: displayTop,
      height: DISPLAY,
    })
    if (attempts > 0) drawAttempts(context, best, color, statsTop - attempts)
    drawStats(context, stats, color, { top: statsTop, row })
  },
}

function statsOf(best: Best, { ranks, records, person }: Wrapped): Stat[] {
  const { event, value, average, under } = best
  const stats: Stat[] = []
  // The ranking is of the personal record, which the best solve of a year need not be.
  const isRecord = records.events.some((record) => record.event === event && record.single?.now === value)
  const rank = ranks.results.find((result) => result.event === event && result.type === 'single')
  if (isRecord && rank) {
    stats.push(
      { value: ordinal(rank.world.now), name: 'in the world' },
      { value: ordinal(rank.country.now), name: `in ${countryInText(person.country)}` },
    )
  }
  if (average > 0) {
    const name = `${averageName(event).toLowerCase()} that round`
    stats.push({ value: formatResult(event, 'average', average), name })
  }
  if (under && under.count > 0) {
    stats.push({ value: number(under.count), name: `${subLimit(under.limit)} ${noun(under.count, 'solve')}` })
  }
  // The place in the round is always known.
  return stats.length > 0 ? stats : [{ value: ordinal(best.place), name: 'in the round' }]
}

/** The round in the order it was solved, with the best solve in the colour of the picture. */
function drawAttempts(context: Context, best: Best, color: FaceColor, top: number): void {
  const { height, inset, largest } = ATTEMPTS
  const texts = best.attempts.map((attempt) => formatResult(best.event, 'single', attempt))
  const width = (WIDTH - (texts.length - 1) * GAP) / texts.length
  const size = Math.min(largest, fittingSize(context, texts, width - 2 * inset))
  context.textAlign = 'center'
  texts.forEach((text, index) => {
    const box = { x: EDGE + index * (width + GAP), y: top, width, height }
    if (index === best.attempt - 1) drawSticker(context, color, box)
    else drawDarkSticker(context, box)
    context.font = heavy(size)
    context.fillText(text, box.x + width / 2, top + (height + CAPITAL * size) / 2)
  })
  context.textAlign = 'left'
}
