import type { FaceColor } from '../../page/Face.tsx'
import { eventName } from '../../text/events.ts'
import { noun, number, ordinal } from '../../text/words.ts'
import type { Wrapped } from '../../wrapped/format.ts'
import {
  CAPITAL,
  drawDarkSticker,
  drawFitted,
  drawHeader,
  drawStats,
  drawSticker,
  drawTimer,
  EDGE,
  fittingSize,
  GAP,
  heavy,
  INSET,
  statRow,
  statRows,
  TIMER,
  WIDTH,
  type Context,
  type Stat,
} from '../paint.ts'
import type { Card } from './card.ts'

const LEAST_HEADER = 440
const MOST_EVENTS = 4
/** From left to right, as on a real one. */
const BLOCKS = [
  { place: 2, height: 350 },
  { place: 1, height: 430 },
  { place: 3, height: 290 },
]
const TALLEST = 430
const BLOCK = { inset: 40, label: 42, largest: 210 }

/** How often the person stood on each step, and in which events. */
export const podiumsCard: Card = {
  name: 'Podiums',
  fits: (wrapped) => totalOf(stepsOf(wrapped)) > 0,
  draw: (context, wrapped, { color }) => {
    const { person, year } = wrapped
    const steps = stepsOf(wrapped)
    const stats = statsOf(wrapped)
    const bottom = TIMER.top - GAP
    const row = statRow(stats, bottom - EDGE - LEAST_HEADER - GAP - TALLEST)
    const statsTop = bottom - statRows(stats) * (row + GAP) + GAP
    const floor = statsTop - GAP
    drawHeader(context, color, {
      name: person.name,
      title: `${year} in podiums`,
      height: floor - TALLEST - GAP - EDGE,
    })
    drawBlocks(context, steps, color, floor)
    drawStats(context, stats, color, { top: statsTop, row })
    const total = totalOf(steps)
    drawTimer(context, { value: String(total), label: noun(total, 'podium') })
  },
}

/** First, second and third places. */
function stepsOf({ events }: Wrapped): number[] {
  return [0, 1, 2].map((step) => events.reduce((sum, { podiums }) => sum + podiums[step], 0))
}

function totalOf(steps: number[]): number {
  return steps.reduce((sum, count) => sum + count, 0)
}

function statsOf({ events }: Wrapped): Stat[] {
  return events
    .map(({ event, podiums }) => ({ event, count: totalOf(podiums) }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, MOST_EVENTS)
    .map(({ event, count }) => ({ value: number(count), name: eventName(event) }))
}

function drawBlocks(context: Context, steps: number[], color: FaceColor, floor: number): void {
  const width = (WIDTH - 2 * GAP) / 3
  const { inset, label, largest } = BLOCK
  const inside = width - 2 * INSET
  const size = Math.min(largest, fittingSize(context, steps.map(number), inside))
  context.textAlign = 'center'
  BLOCKS.forEach(({ place, height }, index) => {
    const box = { x: EDGE + index * (width + GAP), y: floor - height, width, height }
    const count = steps[place - 1]
    if (count > 0) drawSticker(context, color, box)
    else drawDarkSticker(context, box)
    const x = box.x + width / 2
    context.font = heavy(size)
    context.fillText(number(count), x, box.y + inset + CAPITAL * size)
    drawFitted(context, `${ordinal(place)} place`, {
      x,
      y: floor - inset,
      size: label,
      weight: 600,
      width: inside,
    })
  })
  context.textAlign = 'left'
}
