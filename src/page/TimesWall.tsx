import type { CSSProperties } from 'react'
import { formatResult } from '../text/result.ts'
import { useSize, type Size } from './size.ts'
import './times-wall.css'

const FEWEST_COLUMNS = 5
/** The width of a column, the height of a line and the size of the text, where there is room. */
const PRINT = { column: 46, line: 24, text: 15 }
const LARGE_PRINT = { column: 74, line: 38, text: 24 }
const WIDE = 700
/** How much a lifted time grows, where there is room for it. */
const LIFT = 9
/** The width of a character of a time against its size. */
const CHARACTER = 0.52

interface TimesWallProps {
  event: string
  values: number[]
  /** Indexes of the values the intro is about. */
  marked: number[]
  /** Lifts the only marked time out at the second stop, or marks all of them at the first. */
  mode: 'lift' | 'find'
}

/** Every solve of an event as a page of small print. */
export function TimesWall({ event, values, marked, mode }: TimesWallProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  const print = size.width < WIDE ? PRINT : LARGE_PRINT
  const columns = Math.max(FEWEST_COLUMNS, Math.floor(size.width / print.column))
  const line = Math.min(print.line, size.height / Math.ceil(values.length / columns))
  const font = Math.min(print.text, line * 0.85)
  const isMarked = new Set(marked)
  // The slowest go first, so that the marked one is the last to stay.
  const slowestFirst = new Map(
    values
      .map((value, index) => ({ index, value: value < 0 ? Infinity : value }))
      .sort((a, b) => (a.value === b.value ? 0 : b.value - a.value))
      .map(({ index }, position) => [index, position / values.length]),
  )
  return (
    <div
      ref={ref}
      className={`times-wall times-wall--${mode}`}
      aria-hidden="true"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        lineHeight: `${line}px`,
        fontSize: `${font}px`,
      }}
    >
      {values.map((value, index) => {
        const text = formatResult(event, 'single', value)
        const style = {
          '--in': index / values.length,
          '--out': slowestFirst.get(index),
          ...(isMarked.has(index) &&
            mode === 'lift' &&
            lifted({ index, columns, line, size, textWidth: text.length * font * CHARACTER })),
        } as CSSProperties
        return (
          <span key={index} className={isMarked.has(index) ? 'marked' : undefined} style={style}>
            {text}
          </span>
        )
      })}
    </div>
  )
}

interface Place {
  index: number
  columns: number
  line: number
  size: Size
  textWidth: number
}

/** From its place on the wall to the middle, as large as fits. */
function lifted({ index, columns, line, size, textWidth }: Place): Record<string, string | number> {
  const cell = size.width / columns
  const x = size.width / 2 - ((index % columns) + 0.5) * cell
  const y = size.height * 0.38 - (Math.floor(index / columns) + 0.5) * line
  return {
    '--x': `${x}px`,
    '--y': `${y}px`,
    '--scale': textWidth === 0 ? 1 : Math.min(LIFT, size.width / textWidth),
  }
}
