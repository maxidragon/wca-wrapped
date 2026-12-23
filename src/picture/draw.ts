import type { FaceColor } from '../page/Face.tsx'
import { shortEventName } from '../text/events.ts'
import { formatTime } from '../text/result.ts'
import { nameLines, plural } from '../text/words.ts'
import { layOut } from '../timer/segments.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { competitionsPerMonth } from '../wrapped/months.ts'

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

const LEFT = 64
const WIDTH = PICTURE.width - 2 * LEFT
const MIDDLE = PICTURE.width / 2
const MONTHS_IN_ROW = 6
// `first`, `line` and `gap` are shares of the font size: how far down the first line stands,
// the least distance between two lines, and what stays free between their letters.
const HEADING = { top: 110, bottom: 950, largest: 330, first: 0.72, line: 0.82, gap: 0.05 }
const MONTHS = { bottom: 1370, largest: 145, name: 60 }
const TIMER = { top: 1480, height: 300 }

type Context = CanvasRenderingContext2D
type Stretch = 'normal' | 'condensed' | 'ultra-condensed'

const font = (weight: number, size: number, stretch: Stretch = 'normal') =>
  `${stretch} ${weight} ${size}px "Archivo Variable", Arial, sans-serif`

/** The year on one picture, in the fallback font until the page's own is loaded. */
export function drawPicture(context: Context, wrapped: Wrapped, color: FaceColor): void {
  const { face, ink } = FACES[color]
  context.fillStyle = face
  context.fillRect(0, 0, PICTURE.width, PICTURE.height)
  context.fillStyle = ink
  const headingBottom = drawHeading(context, [
    ...nameLines(wrapped.person.name),
    String(wrapped.year),
  ])
  drawMonths(context, wrapped, headingBottom, FACES[color])
  context.textAlign = 'left'
  context.fillStyle = ink
  drawFitted(context, summary(wrapped), { x: LEFT, y: 1440, size: 38, weight: 550, width: WIDTH })
  drawTimer(context, wrapped, color)
  context.textAlign = 'left'
  context.fillStyle = ink
  context.font = font(450, 28)
  context.fillText(`${wrapped.person.id}. Data: World Cube Association`, LEFT, 1850)
}

function summary({ competitions, totals, records }: Wrapped): string {
  const parts = [plural(competitions.length, 'competition'), plural(totals.solves, 'solve')]
  if (records.count > 0) parts.push(plural(records.count, 'personal record'))
  return parts.join(', ')
}

/** Returns where the heading ends. */
function drawHeading(context: Context, lines: string[]): number {
  context.textAlign = 'left'
  context.font = font(850, 100, 'ultra-condensed')
  const measured = lines.map((line) => context.measureText(line))
  const widest = Math.max(...measured.map(({ width }) => width))
  // An accent on the first line stands higher than the letters.
  const first = Math.max(HEADING.first, measured[0].actualBoundingBoxAscent / 100)
  const baselines = [first]
  for (let index = 1; index < lines.length; index++) {
    // The tail of a "g" may stand right above the dot of a "Ż".
    const letters =
      measured[index - 1].actualBoundingBoxDescent + measured[index].actualBoundingBoxAscent
    baselines.push(baselines[index - 1] + Math.max(HEADING.line, letters / 100 + HEADING.gap))
  }
  const height = baselines[baselines.length - 1] + HEADING.line - HEADING.first
  const size = Math.min(
    HEADING.largest,
    (100 * WIDTH) / widest,
    (HEADING.bottom - HEADING.top) / height,
  )
  context.font = font(850, size, 'ultra-condensed')
  lines.forEach((line, index) =>
    context.fillText(line, LEFT, HEADING.top + size * baselines[index]),
  )
  return HEADING.top + size * height
}

function drawMonths(
  context: Context,
  { competitions }: Wrapped,
  headingBottom: number,
  { face, ink }: { face: string; ink: string },
): void {
  const top = headingBottom + 50
  const square = Math.min(MONTHS.largest, (MONTHS.bottom - top) / 2 - MONTHS.name)
  context.textAlign = 'center'
  competitionsPerMonth(competitions).forEach(({ name, count }, month) => {
    const x = LEFT + ((month % MONTHS_IN_ROW) * (WIDTH - square)) / (MONTHS_IN_ROW - 1)
    const y = top + Math.floor(month / MONTHS_IN_ROW) * (square + MONTHS.name)
    context.fillStyle = ink
    context.font = font(550, 30)
    context.fillText(name.slice(0, 3), x + square / 2, y)
    context.globalAlpha = count > 0 ? 1 : 0.16
    fillBox(context, { x, y: y + 12, width: square, height: square, radius: square * 0.18 })
    context.globalAlpha = 1
    if (count === 0) return
    context.fillStyle = face
    context.font = font(800, square * 0.55, 'condensed')
    context.fillText(String(count), x + square / 2, y + 12 + square * 0.7)
  })
}

function drawTimer(context: Context, wrapped: Wrapped, color: FaceColor): void {
  const { top, height } = TIMER
  const pads = { y: top + 28, width: 150, height: height - 56, radius: 36 }
  context.fillStyle = BLACK
  fillBox(context, { x: LEFT, y: top, width: WIDTH, height, radius: 56 })
  if (FACES[color].ink !== BLACK) {
    context.strokeStyle = 'rgba(255, 255, 255, 0.3)'
    context.lineWidth = 3
    context.stroke()
  }
  context.fillStyle = '#33383a'
  fillBox(context, { ...pads, x: LEFT + 28 })
  fillBox(context, { ...pads, x: PICTURE.width - LEFT - 28 - pads.width })
  context.fillStyle = '#b4bfa9'
  fillBox(context, { ...pads, x: 266, width: 548, radius: 22 })

  const { value, label } = headline(wrapped)
  context.fillStyle = '#10140d'
  drawDigits(context, value, top + 52)
  context.textAlign = 'center'
  drawFitted(context, label, { x: MIDDLE, y: top + 248, size: 30, weight: 600, width: 500 })
}

function headline({ best, competitions }: Wrapped): { value: string; label: string } {
  // A year of failed attempts, or of Fewest Moves alone, has no time to show.
  if (!best) {
    const count = competitions.length
    return { value: String(count), label: count === 1 ? 'competition' : 'competitions' }
  }
  const { city } = competitions[best.competition]
  return { value: formatTime(best.value), label: `best ${shortEventName(best.event)} single, ${city}` }
}

function drawDigits(context: Context, value: string, top: number): void {
  const { segments, width } = layOut(value)
  const scale = Math.min(8, 470 / width)
  for (const { x, path, on } of segments) {
    context.save()
    context.translate(MIDDLE - (width * scale) / 2 + 8, top)
    context.transform(1, 0, -0.105, 1, 0, 0)
    context.scale(scale, scale)
    context.translate(x + 1, 0)
    context.globalAlpha = on ? 1 : 0.07
    context.fill(new Path2D(path))
    context.restore()
  }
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
  radius: number
}

function fillBox(context: Context, { x, y, width, height, radius }: Box): void {
  context.beginPath()
  context.roundRect(x, y, width, height, radius)
  context.fill()
}
