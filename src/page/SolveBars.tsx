import type { CSSProperties } from 'react'
import { formatResult } from '../text/result.ts'
import './solve-bars.css'

interface SolveBarsProps {
  event: string
  /** In the order they were made. */
  values: number[]
  /** Keeps the last one back until the second sentence. */
  lastWaits?: boolean
}

/** The solves of a round, one under the other, each as long as it took. */
export function SolveBars({ event, values, lastWaits = false }: SolveBarsProps) {
  const slowest = Math.max(...values)
  return (
    <ol className="solve-bars" aria-hidden="true">
      {values.map((value, index) => {
        const waits = lastWaits && index === values.length - 1
        // A DNF took no time that anybody wrote down.
        const share = value > 0 ? value / slowest : 1
        return (
          <li
            key={index}
            className={waits ? 'solve-waits' : undefined}
            style={{ '--share': share, '--order': index } as CSSProperties}
          >
            <b>{formatResult(event, 'single', value)}</b>
          </li>
        )
      })}
    </ol>
  )
}
