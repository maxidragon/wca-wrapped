import type { FaceColor } from '../../page/Face.tsx'
import { noun, number } from '../../text/words.ts'
import type { Wrapped } from '../../wrapped/format.ts'
import {
  CAPITAL,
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
  statRows,
  TIMER,
  WIDTH,
  type Box,
  type Context,
} from '../paint.ts'
import type { Card } from './card.ts'

type Companion = NonNullable<Wrapped['people']>['together'][number]

const LEAST_HEADER = 440
const OTHERS_ROW = 220
const TOP = { largest: 640, inset: 48, name: 120, line: 1.02, gap: 44, label: 42 }
/** `gap` and `radius` are shares of the side of a tile. */
const TILE = { largest: 120, gap: 0.14, radius: 0.2, missed: 0.18 }

/** Who was at the most of the same competitions, and who came next. */
export const peopleCard: Card = {
  name: 'People',
  fits: (wrapped) => companionsOf(wrapped).length > 0,
  draw: (context, wrapped, { color }) => {
    const { person, year, competitions, people } = wrapped
    const companions = companionsOf(wrapped)
    // None of those with as many competitions comes before the others.
    const first = companions.filter((other) => other.competitions === companions[0].competitions)
    const others = companions
      .slice(first.length)
      .map(({ name, competitions: shared }) => ({ value: number(shared), name }))
    const bottom = TIMER.top - GAP
    const othersTop = bottom - statRows(others) * (OTHERS_ROW + GAP) + GAP
    const floor = othersTop - GAP
    const height = Math.min(TOP.largest, floor - EDGE - LEAST_HEADER - GAP)
    const top = floor - height
    drawHeader(context, color, {
      name: person.name,
      title: `${year} together`,
      height: top - GAP - EDGE,
    })
    drawFirst(context, first, competitions.length, color, { x: EDGE, y: top, width: WIDTH, height })
    drawStats(context, others, color, { top: othersTop, row: OTHERS_ROW })
    const met = people?.met ?? 0
    drawTimer(context, { value: String(met), label: met === 1 ? 'person met' : 'people met' })
  },
}

function companionsOf({ people }: Wrapped): Companion[] {
  // Somebody met once is no more than everybody else.
  return (people?.together ?? []).filter(({ competitions }) => competitions > 1)
}

/** The names, and a tile for each competition of the year, dark where they were there too. */
function drawFirst(
  context: Context,
  first: Companion[],
  total: number,
  color: FaceColor,
  box: Box,
): void {
  drawSticker(context, color, box)
  const x = box.x + INSET
  const width = box.width - 2 * INSET
  const names = first.map(({ name }) => name)
  // Many names share the upper half.
  const size = Math.min(
    TOP.name,
    fittingSize(context, names, width),
    box.height / 2 / (names.length * TOP.line),
  )
  context.font = heavy(size)
  const start = box.y + TOP.inset + CAPITAL * size
  names.forEach((name, index) => context.fillText(name, x, start + index * size * TOP.line))

  const shared = first[0].competitions
  const what = `${shared} of ${total} ${noun(total, 'competition')}`
  const label = `${what} ${first.length > 1 ? 'with each' : 'together'}`
  const bottom = box.y + box.height - TOP.inset
  drawFitted(context, label, { x, y: bottom, size: TOP.label, weight: 600, width })

  const y = start + (names.length - 1) * size * TOP.line + TOP.gap
  const height = bottom - CAPITAL * TOP.label - TOP.gap - y
  drawTiles(context, { count: total, dark: shared }, { x, y, width, height })
}

function drawTiles(
  context: Context,
  { count, dark }: { count: number; dark: number },
  { x, y, width, height }: Box,
): void {
  const { columns, side } = tileGrid(count, width, height)
  const step = side * (1 + TILE.gap)
  const rows = Math.ceil(count / columns)
  const top = y + (height - rows * step + side * TILE.gap) / 2
  context.save()
  for (let index = 0; index < count; index += 1) {
    context.globalAlpha = index < dark ? 1 : TILE.missed
    const left = x + (index % columns) * step
    context.beginPath()
    context.roundRect(left, top + Math.floor(index / columns) * step, side, side, side * TILE.radius)
    context.fill()
  }
  context.restore()
}

/** The number of columns with which the tiles are the largest. */
function tileGrid(count: number, width: number, height: number): { columns: number; side: number } {
  let best = { columns: 1, side: 0 }
  for (let columns = 1; columns <= count; columns += 1) {
    const rows = Math.ceil(count / columns)
    const side = Math.min(
      TILE.largest,
      width / (columns + (columns - 1) * TILE.gap),
      height / (rows + (rows - 1) * TILE.gap),
    )
    // Of equal ones the wider grid.
    if (side >= best.side) best = { columns, side }
  }
  return best
}
