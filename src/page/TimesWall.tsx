import type { CSSProperties } from 'react'
import { formatResult } from '../text/result.ts'
import { useSize, type Size } from './size.ts'
import './times-wall.css'

/** The height of a line, the width of a character and the gap beside a time, against the type. */
const LINE = 1.45
const CHARACTER = 0.52
const GAP = 0.9
const LARGEST = 64

interface TimesWallProps {
  event: string
  values: number[]
  /** Indexes of the values that stand out at the second sentence. */
  marked?: number[]
}

/** Every solve of an event, in type of a size that fills the picture. */
export function TimesWall({ event, values, marked = [] }: TimesWallProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  const texts = values.map((value) => formatResult(event, 'single', value))
  const { columns, font } = print(texts, size)
  return (
    <div
      ref={ref}
      className="times-wall"
      aria-hidden="true"
      style={{
        gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
        fontSize: `${font}px`,
      }}
    >
      {texts.map((text, index) => (
        <span
          key={index}
          className={marked.includes(index) ? 'marked' : undefined}
          style={{ '--in': index / values.length } as CSSProperties}
        >
          {text}
        </span>
      ))}
    </div>
  )
}

/** The number of columns that leaves room for the largest type. */
function print(texts: string[], { width, height }: Size): { columns: number; font: number } {
  const letters = Math.max(...texts.map((text) => text.length))
  let best = { columns: 1, font: 0 }
  for (let columns = 1; columns <= texts.length; columns++) {
    const font = Math.min(
      LARGEST,
      width / columns / (letters * CHARACTER + GAP),
      height / Math.ceil(texts.length / columns) / LINE,
    )
    if (font > best.font) best = { columns, font }
  }
  return best
}
