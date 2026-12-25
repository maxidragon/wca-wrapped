import type { FaceColor } from '../page/Face.tsx'
import { DIGIT_HEIGHT, layOut } from '../timer/segments.ts'

/** The size of a story on a phone. */
export const PICTURE = { width: 1080, height: 1920 }

export const BLACK = '#111314'
export const FACES: Record<FaceColor, { face: string; ink: string }> = {
  white: { face: '#fff', ink: BLACK },
  yellow: { face: '#ffd500', ink: BLACK },
  green: { face: '#009b48', ink: BLACK },
  blue: { face: '#0046ad', ink: '#fff' },
  red: { face: '#b71234', ink: '#fff' },
  orange: { face: '#ff5800', ink: BLACK },
}

/** The pads of the timer, and stickers that are not to stand out. */
const PAD = '#33383a'

/** The card is one face of a cube: stickers in the chosen colour on black plastic. */
export const EDGE = 40
export const GAP = 20
export const WIDTH = PICTURE.width - 2 * EDGE
export const RADIUS = 40
/** What stays free inside a sticker, left and right. */
export const INSET = 44
// `rest` is what the display needs besides its digits.
export const TIMER = { top: 1500, height: 316, pad: 150, rest: 146.8 }
const FOOTER = 1874

/** How high a capital or a digit is, as a share of the font size. */
export const CAPITAL = 0.7
// `line` and `gap` are shares of the font size: the least distance between two lines, and what
// stays free between their letters. Under `oneLine` a name reads better on two lines.
const NAME = { largest: 136, oneLine: 92, line: 0.84, gap: 0.05 }
const HEADER = { inset: 48, gap: 44 }
// `rest` is what a sticker needs besides its number, with room for the tail of a comma.
const STAT = { largestRow: 360, inset: 34, label: 42, rest: 148 }

export type Context = CanvasRenderingContext2D
type Stretch = 'normal' | 'condensed' | 'ultra-condensed'

export const font = (weight: number, size: number, stretch: Stretch = 'normal') =>
  `${stretch} ${weight} ${size}px "Archivo Variable", Arial, sans-serif`
export const heavy = (size: number) => font(850, size, 'ultra-condensed')

interface Header {
  name: string
  title: string
  height: number
}

/** Whose picture it is above, and what is on it below, as large as it fits. */
export function drawHeader(context: Context, color: FaceColor, { name, title, height }: Header): void {
  drawSticker(context, color, { x: EDGE, y: EDGE, width: WIDTH, height })
  const x = EDGE + INSET
  const width = WIDTH - 2 * INSET
  const nameBottom = drawName(context, name, {
    x,
    y: EDGE + HEADER.inset,
    width,
  })
  const bottom = EDGE + height - HEADER.inset
  context.font = heavy(
    Math.min(fittingSize(context, [title], width), (bottom - nameBottom - HEADER.gap) / CAPITAL),
  )
  context.fillText(title, x, bottom)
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

export interface Stat {
  value: string
  name: string
}

/** The height of a row of stats when so many of them share the room, with a gap above each row. */
export function statRow(stats: Stat[], room: number): number {
  return Math.min(STAT.largestRow, room / statRows(stats) - GAP)
}

export function statRows(stats: Stat[]): number {
  return Math.ceil(stats.length / 2)
}

/** Two stickers in a row. Of an odd number the first one takes a whole row. */
export function drawStats(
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
      stats.map(({ value }) => value),
      inside,
    ),
  )
  const alone = stats.length % 2
  stats.forEach(({ value, name }, index) => {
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
    context.fillText(value, x, box.y + STAT.inset + size * CAPITAL)
    const y = box.y + row - STAT.inset
    drawFitted(context, name, { x, y, size: STAT.label, weight: 600, width: inside })
  })
}

interface Display {
  value: string
  label: string
  top?: number
  height?: number
}

export interface Row {
  name: string
  note: string | null
  value: string
}

// The type is in shares of the height of a row.
const ROW = {
  largest: 320,
  leastHeader: 440,
  valueWidth: 380,
  name: 0.32,
  note: 0.23,
  between: 0.15,
  value: 0.72,
}

interface List {
  name: string
  title: string
  rows: Row[]
}

/** A sticker for each row between the timer and a header that takes what they leave. */
export function drawRows(context: Context, color: FaceColor, { name: owner, title, rows }: List): void {
  const bottom = TIMER.top - GAP
  const row = Math.min(ROW.largest, (bottom - EDGE - ROW.leastHeader) / rows.length - GAP)
  const top = bottom - rows.length * (row + GAP) + GAP
  drawHeader(context, color, { name: owner, title, height: top - GAP - EDGE })
  const values = rows.map(({ value }) => value)
  const size = Math.min((row * ROW.value) / CAPITAL, fittingSize(context, values, ROW.valueWidth))
  const nameSize = row * ROW.name
  const noteSize = row * ROW.note
  const width = WIDTH - ROW.valueWidth - 3 * INSET
  rows.forEach(({ name, note, value }, index) => {
    const y = top + index * (row + GAP)
    drawSticker(context, color, { x: EDGE, y, width: WIDTH, height: row })
    const x = EDGE + INSET
    const lines = CAPITAL * nameSize + (note === null ? 0 : row * ROW.between + CAPITAL * noteSize)
    const baseline = y + (row - lines) / 2 + CAPITAL * nameSize
    drawFitted(context, name, { x, y: baseline, size: nameSize, weight: 750, width })
    if (note !== null) {
      const below = y + (row + lines) / 2
      drawFitted(context, note, { x, y: below, size: noteSize, weight: 500, width })
    }
    context.textAlign = 'right'
    context.font = heavy(size)
    context.fillText(value, EDGE + WIDTH - INSET, y + (row + CAPITAL * size) / 2)
    context.textAlign = 'left'
  })
}

/** The timer lies on the same plastic: its display between two pads. */
export function drawTimer(
  context: Context,
  { value, label, top = TIMER.top, height = TIMER.height }: Display,
): void {
  const { pad } = TIMER
  context.fillStyle = PAD
  fillBox(context, { x: EDGE, y: top, width: pad, height })
  fillBox(context, { x: PICTURE.width - EDGE - pad, y: top, width: pad, height })
  context.fillStyle = '#b4bfa9'
  const width = WIDTH - 2 * (pad + GAP)
  fillBox(context, { x: EDGE + pad + GAP, y: top, width, height })

  context.fillStyle = '#10140d'
  drawDigits(context, value, {
    y: top + 44,
    width: width - 2 * INSET,
    largest: (height - TIMER.rest) / DIGIT_HEIGHT,
  })
  context.textAlign = 'center'
  drawFitted(context, label, {
    x: PICTURE.width / 2,
    y: top + height - 40,
    size: 38,
    weight: 600,
    width: width - 2 * INSET,
  })
}

export function drawFooter(context: Context, id: string): void {
  context.fillStyle = '#b9bfbd'
  context.font = font(500, 30)
  context.textAlign = 'left'
  context.fillText(id, EDGE + 8, FOOTER)
  context.textAlign = 'right'
  context.fillText('Data: World Cube Association', PICTURE.width - EDGE - 8, FOOTER)
}

function drawDigits(
  context: Context,
  value: string,
  { y, width: room, largest }: { y: number; width: number; largest: number },
): void {
  const { segments, width } = layOut(value)
  const scale = Math.min(largest, room / width)
  // Smaller digits stand in the middle of the room that the largest take.
  const top = y + ((largest - scale) * DIGIT_HEIGHT) / 2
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
export function fittingSize(context: Context, lines: string[], width: number): number {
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
export function drawFitted(context: Context, text: string, { x, y, size, weight, width }: FittedText): void {
  context.font = font(weight, size)
  const measured = context.measureText(text).width
  if (measured > width) context.font = font(weight, (size * width) / measured)
  context.fillText(text, x, y)
}

export interface Box {
  x: number
  y: number
  width: number
  height: number
}

/** Leaves the colour of its text as the one to go on with. */
export function drawSticker(context: Context, color: FaceColor, box: Box): void {
  const { face, ink } = FACES[color]
  context.fillStyle = face
  fillBox(context, box)
  context.fillStyle = ink
}

/** A sticker that stands back behind the coloured ones. */
export function drawDarkSticker(context: Context, box: Box): void {
  context.fillStyle = PAD
  fillBox(context, box)
  context.fillStyle = '#fff'
}

function fillBox(context: Context, { x, y, width, height }: Box): void {
  context.beginPath()
  context.roundRect(x, y, width, height, RADIUS)
  context.fill()
}
