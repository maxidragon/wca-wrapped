import { useEffect, useState, type CSSProperties } from 'react'
import { number } from '../text/words.ts'
import { prefersStillness } from './motion.ts'
import { useStageStep } from './stage.ts'
import './rank-board.css'

/** The rows above and below the person's own. */
const NEIGHBOURS = [-3, -2, -1, 0, 1, 2, 3]
const CLIMB_MS = 1800

interface RankBoardProps {
  name: string
  /** The rank at the first stop. */
  before: number
  /** The rank at the second stop. */
  now: number
}

/** The part of a ranking around one person, which runs past them as they climb. */
export function RankBoard({ name, before, now }: RankBoardProps) {
  const rank = useRunTo(useStageStep() === 1 ? now : before)
  const characters = number(Math.max(before, now)).length
  return (
    <ol className="rank-board" aria-hidden="true" style={{ '--characters': characters } as CSSProperties}>
      {NEIGHBOURS.map((offset) => {
        const place = rank + offset
        return (
          <li key={offset} className={offset === 0 ? 'rank-own' : undefined}>
            {place > 0 && (
              <>
                <b>{number(place)}</b>
                {offset === 0 ? <span>{name}</span> : <i style={barOf(place)} />}
              </>
            )}
          </li>
        )
      })}
    </ol>
  )
}

/** A stroke in place of a name, as long as a name could be, and always the same at one rank. */
function barOf(place: number): CSSProperties {
  return { width: `${45 + ((place * 37) % 50)}%` }
}

/** Goes through the numbers up to a new target, slower towards the end. */
function useRunTo(target: number): number {
  const [run, setRun] = useState({ from: target, target, share: 1 })
  // A new target starts from the number that is shown.
  if (run.target !== target) setRun({ from: shownIn(run), target, share: 0 })

  useEffect(() => {
    const show = (share: number) =>
      setRun((current) => (current.target === target ? { ...current, share } : current))
    const start = performance.now()
    let frame = requestAnimationFrame(function tick(time) {
      const share = prefersStillness() ? 1 : Math.min(1, Math.max(0, time - start) / CLIMB_MS)
      show(share)
      if (share < 1) frame = requestAnimationFrame(tick)
    })
    return () => cancelAnimationFrame(frame)
  }, [target])

  return shownIn(run)
}

function shownIn({ from, target, share }: { from: number; target: number; share: number }): number {
  return Math.round(target + (from - target) * (1 - share) ** 4)
}
