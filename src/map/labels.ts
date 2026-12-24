import type { Size } from '../page/size.ts'
import type { Stop } from './trip.ts'

export const SQUARE = 16
/** A new place's square grows when the names come, see trip-map.css. */
const NEW_SQUARE = SQUARE * 1.35
/** `letter` is the width of a wide one, and `baseline` is down from the top. */
const LABEL = { letter: 9.5, height: 21, baseline: 14 }
/** From the middle of a square to the name next to it. */
const NEXT_TO = 13
const EDGE = 8
/** How far from its square a name can go, with a line between them. */
const FAR = { from: 36, to: 150, step: 12, directions: 16 }

interface Point {
  x: number
  y: number
}

interface Box {
  left: number
  right: number
  top: number
  bottom: number
}

interface Line {
  x1: number
  y1: number
  x2: number
  y2: number
}

export interface Label {
  text: string
  /** The middle of the text, and its baseline. */
  x: number
  y: number
  /** From the square to a name that had no room next to it. */
  line: Line | null
  along: number
  isNew: boolean
}

/**
 * The names of the places, none of them over another or over a square. A new place that has no
 * room for its name next to it gets it further away, and one that was not new goes without.
 */
export function placeLabels(stops: Stop[], size: Size): Label[] {
  const squares = stops.map(({ x, y, isNew }) => boxAround({ x, y }, isNew ? NEW_SQUARE : SQUARE))
  const labels: Label[] = []
  const names: Box[] = []
  const lines: Line[] = []

  const isFree = (box: Box) =>
    box.left >= EDGE &&
    box.right <= size.width - EDGE &&
    box.top >= 0 &&
    box.bottom <= size.height &&
    ![...squares, ...names].some((other) => overlap(box, other)) &&
    !lines.some((line) => crosses(line, box))
  const add = ({ city, along, isNew }: Stop, box: Box, line: Line | null) => {
    names.push(box)
    if (line) lines.push(line)
    const x = (box.left + box.right) / 2
    labels.push({ text: city, x, y: box.top + LABEL.baseline, line, along, isNew })
  }
  const freeNextTo = (stop: Stop) => boxesNextTo(stop, size).filter(isFree)

  let unnamed = stops.filter(({ isNew }) => isNew)
  for (;;) {
    const choices = unnamed
      .map((stop) => ({ stop, boxes: freeNextTo(stop) }))
      .filter(({ boxes }) => boxes.length > 0)
      .sort((a, b) => a.boxes.length - b.boxes.length)
    if (choices.length === 0) break
    // Who has the fewest places to choose from goes first, and takes the one others need least.
    const [{ stop, boxes }, ...others] = choices
    const needed = others.flatMap((other) => other.boxes)
    const inTheWay = boxes.map((box) => needed.filter((other) => overlap(box, other)).length)
    add(stop, boxes[inTheWay.indexOf(Math.min(...inTheWay))], null)
    unnamed = unnamed.filter((other) => other !== stop)
  }

  for (const stop of unnamed) {
    // Squares that touch this one cannot be avoided by a line that starts here.
    const others = squares.filter((square) => !contains(square, stop))
    const free = boxesFurtherFrom(stop).filter(isFree)
    const clear = free.filter((box) => !squares.some((square) => overlap(box, widened(square))))
    const without = (boxes: Box[], obstacles: Box[]) =>
      boxes.find((box) => !obstacles.some((other) => crosses(lineTo(stop, box), other)))
    // A line under a name can still be followed, one through a square leads to the wrong place.
    const box =
      without(clear, [...others, ...names]) ??
      without(clear, others) ??
      without(free, others) ??
      free.at(0)
    if (box) add(stop, box, lineTo(stop, box))
  }

  for (const stop of stops.filter(({ isNew }) => !isNew)) {
    // Another visit needs no second name.
    if (labels.some(({ text }) => text === stop.city)) continue
    const box = freeNextTo(stop).at(0)
    if (box) add(stop, box, null)
  }
  return labels
}

/** Below the square first, then above it and beside it. */
function boxesNextTo({ city, x, y }: Stop, { width }: Size): Box[] {
  const half = widthOf(city) / 2
  const middle = Math.max(half + EDGE, Math.min(width - half - EDGE, x))
  const down = NEXT_TO + LABEL.height / 2
  return [
    { x: middle, y: y + down },
    { x: middle, y: y - down },
    { x: x + NEXT_TO + half, y },
    { x: x - NEXT_TO - half, y },
  ].map((point) => boxAround(point, widthOf(city), LABEL.height))
}

/** All around the square, the nearest first. */
function boxesFurtherFrom({ city, x, y }: Stop): Box[] {
  const width = widthOf(city)
  const boxes: Box[] = []
  for (let far = FAR.from; far <= FAR.to; far += FAR.step) {
    for (let index = 0; index < FAR.directions; index += 1) {
      const angle = (index / FAR.directions) * 2 * Math.PI
      const [right, down] = [Math.sin(angle), Math.cos(angle)]
      const middle = { x: x + right * (far + width / 2), y: y + down * far }
      boxes.push(boxAround(middle, width, LABEL.height))
    }
  }
  return boxes
}

function widthOf(city: string): number {
  return city.length * LABEL.letter
}

function boxAround({ x, y }: Point, width: number, height = width): Box {
  return { left: x - width / 2, right: x + width / 2, top: y - height / 2, bottom: y + height / 2 }
}

/** With the room around a square in which a name looks like its own. */
function widened({ left, right, top, bottom }: Box): Box {
  return {
    left: left - NEXT_TO,
    right: right + NEXT_TO,
    top: top - NEXT_TO,
    bottom: bottom + NEXT_TO,
  }
}

function lineTo({ x, y }: Point, { left, right, top, bottom }: Box): Line {
  return {
    x1: x,
    y1: y,
    x2: Math.max(left, Math.min(right, x)),
    y2: Math.max(top, Math.min(bottom, y)),
  }
}

function overlap(a: Box, b: Box): boolean {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
}

function contains({ left, right, top, bottom }: Box, { x, y }: Point): boolean {
  return left <= x && x <= right && top <= y && y <= bottom
}

/** Whether any part of the line is inside the box. */
function crosses({ x1, y1, x2, y2 }: Line, { left, right, top, bottom }: Box): boolean {
  let [from, to] = [0, 1]
  for (const [start, step, low, high] of [
    [x1, x2 - x1, left, right],
    [y1, y2 - y1, top, bottom],
  ]) {
    if (step === 0) {
      if (start <= low || start >= high) return false
      continue
    }
    const [one, other] = [(low - start) / step, (high - start) / step]
    from = Math.max(from, Math.min(one, other))
    to = Math.min(to, Math.max(one, other))
  }
  return from < to
}
