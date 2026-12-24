import type { FaceColor } from '../page/Face.tsx'
import { shortEventName } from '../text/events.ts'
import { formatTime } from '../text/result.ts'
import { noun, number } from '../text/words.ts'
import { DIGIT_HEIGHT, layOut } from '../timer/segments.ts'
import { countriesVisited, newCountries } from '../wrapped/countries.ts'
import type { Wrapped } from '../wrapped/format.ts'

/** The size of a story on a phone. */
export const PICTURE = { width: 1080, height: 1920 }

const BLACK = '#111314'
const FACES: Record<FaceColor, { face: string; ink: string }> = {
  white: { face: '#fff', ink: BLACK },
  yellow: { face: '#ffd500', ink: BLACK },
  green: { face: '#009b48', ink: BLACK },
  blue: { face: '#0046ad', ink: '#fff' },
  red: { face: '#b71234', ink: '#fff' },
  orange: { face: '#ff5800', ink: BLACK },
}

/** The card is one face of a cube: stickers in the chosen colour on black plastic. */
const EDGE = 40
const GAP = 20
const WIDTH = PICTURE.width - 2 * EDGE
const RADIUS = 40
/** What stays free inside a sticker, left and right. */
const INSET = 44
const TIMER = { top: 1500, height: 316, pad: 150 }
const FOOTER = 1874

/** How high a capital or a digit is, as a share of the font size. */
const CAPITAL = 0.7
// `line` and `gap` are shares of the font size: the least distance between two lines, and what
// stays free between their letters. Under `oneLine` a name reads better on two lines.
const NAME = { largest: 136, oneLine: 92, line: 0.84, gap: 0.05 }
const HEADER = { height: 590, inset: 48, gap: 44 }
// `rest` is what a sticker needs besides its number, with room for the tail of a comma.
const STAT = { largestRow: 360, inset: 34, label: 42, rest: 148 }

type Context = CanvasRenderingContext2D
type Stretch = 'normal' | 'condensed' | 'ultra-condensed'

const font = (weight: number, size: number, stretch: Stretch = 'normal') =>
  `${stretch} ${weight} ${size}px "Archivo Variable", Arial, sans-serif`
const heavy = (size: number) => font(850, size, 'ultra-condensed')

/** The year on one picture, in the fallback font until the page's own is loaded. */
export function drawPicture(context: Context, wrapped: Wrapped, color: FaceColor): void {
  context.fillStyle = BLACK
  context.fillRect(0, 0, PICTURE.width, PICTURE.height)
  context.textAlign = 'left'
  const stats = shownStats(wrapped)
  const rows = Math.ceil(stats.length / 2)
  const bottom = TIMER.top - GAP
  const row = Math.min(STAT.largestRow, (bottom - EDGE - HEADER.height) / rows - GAP)
  const statsTop = bottom - rows * (row + GAP) + GAP
  drawHeader(context, wrapped, color, statsTop - GAP - EDGE)
  drawStats(context, stats, color, { top: statsTop, row })
  drawTimer(context, wrapped)
  drawFooter(context, wrapped.person.id)
}

/** Whose year it is above, and which one below, as large as it fits. */
function drawHeader(context: Context, wrapped: Wrapped, color: FaceColor, height: number): void {
  drawSticker(context, color, { x: EDGE, y: EDGE, width: WIDTH, height })
  const x = EDGE + INSET
  const width = WIDTH - 2 * INSET
  const nameBottom = drawName(context, wrapped.person.name, {
    x,
    y: EDGE + HEADER.inset,
    width,
  })
  const bottom = EDGE + height - HEADER.inset
  const year = String(wrapped.year)
  context.font = heavy(
    Math.min(fittingSize(context, [year], width), (bottom - nameBottom - HEADER.gap) / CAPITAL),
  )
  context.fillText(year, x, bottom)
}

/** Returns where the name ends. */
function drawName(context: Context, name: string, { x, y, width }: Omit<Box, 'height'>): number {
  const oneLine = fittingSize(context, [name], width)
  const lines = oneLine < NAME.oneLine ? twoLines(context, name) : [name]
  const size = Math.min(NAME.largest, fittingSize(context, lines, width))
  context.font = heavy(size)
  const measured = lines.map((line) => context.measureText(line))
  // An accent on the first line stands higher than the letters.
  let baseline = y + Math.max(CAPITAL * size, measured[0].actualBoundingBoxAscent)
  lines.forEach((line, index) => {
    if (index > 0) {
      // The tail of a "g" may stand right above the dot of a "Ż".
      const letters =
        measured[index - 1].actualBoundingBoxDescent + measured[index].actualBoundingBoxAscent
      baseline += Math.max(NAME.line * size, letters + NAME.gap * size)
    }
    context.fillText(line, x, baseline)
  })
  return baseline
}

/** The name broken where its two lines are the most even. */
function twoLines(context: Context, name: string): string[] {
  const words = name.split(/\s+/)
  const breaks = words
    .slice(1)
    .map((_, index) => [words.slice(0, index + 1).join(' '), words.slice(index + 1).join(' ')])
  return breaks.reduce(
    (best, lines) => (widest(context, lines) < widest(context, best) ? lines : best),
    [name],
  )
}

interface Stat {
  count: number
  name: string
}

/** What there was in the year, without what there was none of. */
function shownStats(wrapped: Wrapped): Stat[] {
  const { competitions, totals, records } = wrapped
  const countries = countriesVisited(competitions).length
  return [
    { count: competitions.length, name: noun(competitions.length, 'competition') },
    { count: totals.solves, name: noun(totals.solves, 'solve') },
    { count: records.count, name: noun(records.count, 'personal record') },
    { count: totals.podiums, name: noun(totals.podiums, 'podium') },
    // Everybody has been to one.
    { count: countries > 1 ? countries : 0, name: 'countries' },
    newCountriesStat(newCountries(wrapped).length),
  ].filter(({ count }) => count > 0)
}

function newCountriesStat(count: number): Stat {
  return { count, name: count === 1 ? 'new country' : 'new countries' }
}

/** Two stickers in a row. Of an odd number the first one takes a whole row. */
function drawStats(
  context: Context,
  stats: Stat[],
  color: FaceColor,
  { top, row }: { top: number; row: number },
): void {
  const half = (WIDTH - GAP) / 2
  const inside = half - 2 * INSET
  const size = Math.min(
    (row - STAT.rest) / CAPITAL,
    fittingSize(
      context,
      stats.map(({ count }) => number(count)),
      inside,
    ),
  )
  const alone = stats.length % 2
  stats.forEach(({ count, name }, index) => {
    const cell = index === 0 ? 0 : index + alone
    const box = {
      x: EDGE + (cell % 2) * (half + GAP),
      y: top + Math.floor(cell / 2) * (row + GAP),
      width: index < alone ? WIDTH : half,
      height: row,
    }
    drawSticker(context, color, box)
    const x = box.x + INSET
    context.font = heavy(size)
    context.fillText(number(count), x, box.y + STAT.inset + size * CAPITAL)
    const y = box.y + row - STAT.inset
    drawFitted(context, name, { x, y, size: STAT.label, weight: 600, width: inside })
  })
}

/** The timer lies on the same plastic: its display between two pads. */
function drawTimer(context: Context, wrapped: Wrapped): void {
  const { top, height, pad } = TIMER
  context.fillStyle = '#33383a'
  fillBox(context, { x: EDGE, y: top, width: pad, height })
  fillBox(context, { x: PICTURE.width - EDGE - pad, y: top, width: pad, height })
  context.fillStyle = '#b4bfa9'
  const width = WIDTH - 2 * (pad + GAP)
  fillBox(context, { x: EDGE + pad + GAP, y: top, width, height })

  const { value, label } = headline(wrapped)
  context.fillStyle = '#10140d'
  drawDigits(context, value, { y: top + 44, width: width - 2 * INSET })
  context.textAlign = 'center'
  drawFitted(context, label, {
    x: PICTURE.width / 2,
    y: top + height - 40,
    size: 38,
    weight: 600,
    width: width - 2 * INSET,
  })
}

function drawFooter(context: Context, id: string): void {
  context.fillStyle = '#b9bfbd'
  context.font = font(500, 30)
  context.textAlign = 'left'
  context.fillText(id, EDGE + 8, FOOTER)
  context.textAlign = 'right'
  context.fillText('Data: World Cube Association', PICTURE.width - EDGE - 8, FOOTER)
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

const LARGEST_DIGITS = 9.4

function drawDigits(
  context: Context,
  value: string,
  { y, width: room }: { y: number; width: number },
): void {
  const { segments, width } = layOut(value)
  const scale = Math.min(LARGEST_DIGITS, room / width)
  // Smaller digits stand in the middle of the room that the largest take.
  const top = y + ((LARGEST_DIGITS - scale) * DIGIT_HEIGHT) / 2
  for (const { x, path, on } of segments) {
    context.save()
    context.translate((PICTURE.width - width * scale) / 2 + scale, top)
    context.transform(1, 0, -0.105, 1, 0, 0)
    context.scale(scale, scale)
    context.translate(x + 1, 0)
    context.globalAlpha = on ? 1 : 0.07
    context.fill(new Path2D(path))
    context.restore()
  }
}

/** The size at which the widest line in the heavy type takes the whole width. */
function fittingSize(context: Context, lines: string[], width: number): number {
  return (100 * width) / widest(context, lines)
}

/** How wide the lines are in the heavy type at 100 pixels. */
function widest(context: Context, lines: string[]): number {
  context.font = heavy(100)
  return Math.max(...lines.map((line) => context.measureText(line).width))
}

interface FittedText {
  x: number
  y: number
  size: number
  weight: number
  width: number
}

/** Smaller than asked for where the text would be too wide. */
function drawFitted(context: Context, text: string, { x, y, size, weight, width }: FittedText): void {
  context.font = font(weight, size)
  const measured = context.measureText(text).width
  if (measured > width) context.font = font(weight, (size * width) / measured)
  context.fillText(text, x, y)
}

interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Leaves the colour of its text as the one to go on with. */
function drawSticker(context: Context, color: FaceColor, box: Box): void {
  const { face, ink } = FACES[color]
  context.fillStyle = face
  fillBox(context, box)
  context.fillStyle = ink
}

function fillBox(context: Context, { x, y, width, height }: Box): void {
  context.beginPath()
  context.roundRect(x, y, width, height, RADIUS)
  context.fill()
}
