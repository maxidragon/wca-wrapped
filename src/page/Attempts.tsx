import { formatResult } from '../text/result.ts'
import './attempts.css'

const AVERAGE_OF = 5

/** The attempts of a round, the two that an average of five drops in brackets. */
export function Attempts({ event, attempts }: { event: string; attempts: number[] }) {
  const dropped = attempts.length === AVERAGE_OF ? droppedIndexes(attempts) : []
  return (
    <div className="attempts">
      {attempts.map((attempt, index) => {
        const text = formatResult(event, 'single', attempt)
        return <span key={index}>{dropped.includes(index) ? `(${text})` : text}</span>
      })}
    </div>
  )
}

function droppedIndexes(attempts: number[]): number[] {
  const order = attempts
    .map((attempt, index) => ({ index, time: attempt < 0 ? Infinity : attempt }))
    // Two DNFs are Infinity both, and their difference is not a number.
    .sort((a, b) => (a.time === b.time ? a.index - b.index : a.time - b.time))
  return [order[0].index, order[order.length - 1].index]
}
