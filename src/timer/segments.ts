/** Seven-segment characters, each 10 by 18 units. */

export interface Segment {
  /** How far right the character starts. */
  x: number
  path: string
  on: boolean
}

const across = (y: number) => `M1.4 ${y}l.95-.95h5.3l.95.95-.95.95h-5.3z`
const down = (x: number, y: number) => `M${x} ${y}l.95.95v5.3l-.95.95-.95-.95v-5.3z`

const PATHS = {
  a: across(1),
  b: down(9, 1.4),
  c: down(9, 9.4),
  d: across(17),
  e: down(1, 9.4),
  f: down(1, 1.4),
  g: across(9),
}

const LIT: Record<string, string> = {
  0: 'abcdef',
  1: 'bc',
  2: 'abged',
  3: 'abgcd',
  4: 'fgbc',
  5: 'afgcd',
  6: 'afgedc',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
  '-': 'g',
  d: 'bcdeg',
  n: 'ceg',
  F: 'aefg',
}

const DOTS: Record<string, string> = {
  '.': 'M.2 16h2v2h-2z',
  ':': 'M.2 5h2v2h-2zM.2 12h2v2h-2z',
}

export const DIGIT_HEIGHT = 18
const DIGIT_STEP = 12
const DOT_STEP = 3.4
const GAP = 2

/** The segments of a text and its width. A segment that is off is drawn too, only faintly. */
export function layOut(text: string): { segments: Segment[]; width: number } {
  const segments: Segment[] = []
  let x = 0
  for (const character of text) {
    if (character in DOTS) {
      segments.push({ x, path: DOTS[character], on: true })
      x += DOT_STEP
      continue
    }
    for (const [name, path] of Object.entries(PATHS)) {
      segments.push({ x, path, on: LIT[character]?.includes(name) ?? false })
    }
    x += DIGIT_STEP
  }
  return { segments, width: x - GAP }
}
