import type { CSSProperties } from 'react'
import { formatResult } from '../text/result.ts'
import './solve-bars.css'

interface SolveBarsProps {
  event: string
  /** In the order they were made. */
  values: number[]
  /** The index of the solve that is kept back until the second sentence, with all that follow it. */
  waitsFrom?: number
}

/** The solves of a round, one under the other, each as long as it took. */
export function SolveBars({ event, values, waitsFrom = values.length }: SolveBarsProps) {
  const slowest = Math.max(...values)
  return (
    <ol className="solve-bars" aria-hidden="true">
      {values.map((value, index) => {
        // A DNF took no time that anybody wrote down.
        const share = value > 0 ? value / slowest : 1
        const order = index < waitsFrom ? index : index - waitsFrom
        return (
          <li
            key={index}
            className={waitingClass(index, waitsFrom)}
            style={{ '--share': share, '--order': order } as CSSProperties}
          >
            <span className="solve-bar">
              <b>{formatResult(event, 'single', value)}</b>
            </span>
          </li>
        )
      })}
    </ol>
  )
}

function waitingClass(index: number, waitsFrom: number): string | undefined {
  if (index < waitsFrom) return undefined
  return index === waitsFrom ? 'solve-waits' : 'solve-follows'
}
