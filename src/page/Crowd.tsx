import type { CSSProperties } from 'react'
import { useSize, type Size } from './size.ts'
import './crowd.css'

/** People come in so many groups, one after another. */
const WAVES = 14
const LARGEST = 110
/** The height of the place of a person against its width. */
const TALL = 1.25

interface CrowdProps {
  count: number
  /** How many of them get the second colour at the second stop. */
  marked: number
}

/** One figure for each person. */
export function Crowd({ count, marked }: CrowdProps) {
  const [ref, size] = useSize<HTMLDivElement>()
  const width = personWidth(count, size)
  const columns = Math.max(1, Math.floor(size.width / width))
  const waves = Array.from({ length: WAVES }, () => ({ plain: '', marked: '' }))
  if (size.width > 0) {
    shuffled(count).forEach((person, order) => {
      const x = (person % columns) * width
      const y = Math.floor(person / columns) * width * TALL
      waves[order % WAVES][order < marked ? 'marked' : 'plain'] += personPath(x, y, width)
    })
  }
  return (
    <div ref={ref} className="crowd" aria-hidden="true">
      <svg width={size.width} height={size.height}>
        {waves.map((wave, index) => (
          <g key={index} style={{ '--wave': index / WAVES } as CSSProperties}>
            <path d={wave.plain} />
            <path className="crowd-marked" d={wave.marked} />
          </g>
        ))}
      </svg>
    </div>
  )
}

/** The largest width at which everybody fits. */
function personWidth(count: number, { width, height }: Size): number {
  let person = LARGEST
  while (person > 2 && Math.floor(width / person) * Math.floor(height / (person * TALL)) < count) {
    person -= 0.5
  }
  return person
}

/** Always in the same order, so that a new size of the window does not choose other people. */
function shuffled(count: number): number[] {
  const weight = (index: number) => (Math.sin(index + 1) * 10_000) % 1
  return Array.from({ length: count }, (_, index) => index).sort((a, b) => weight(a) - weight(b))
}

/** A head over a pair of shoulders. */
function personPath(left: number, top: number, width: number): string {
  const at = (x: number, y: number) =>
    `${(left + x * width).toFixed(1)} ${(top + y * width).toFixed(1)}`
  const radius = (share: number) => (share * width).toFixed(1)
  const head = radius(0.21)
  const shoulders = radius(0.36)
  return (
    `M${at(0.29, 0.29)}A${head} ${head} 0 1 1 ${at(0.71, 0.29)}A${head} ${head} 0 1 1 ${at(0.29, 0.29)}Z` +
    `M${at(0.14, 1.08)}V${(top + 0.92 * width).toFixed(1)}A${shoulders} ${shoulders} 0 0 1 ${at(0.86, 0.92)}V${(top + 1.08 * width).toFixed(1)}Z`
  )
}
