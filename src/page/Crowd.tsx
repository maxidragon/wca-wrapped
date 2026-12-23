import type { CSSProperties, ReactNode } from 'react'
import { useSize } from './size.ts'
import { useStageStep } from './stage.ts'
import './crowd.css'

/** More squares than this are too small to see and too many to move. */
const MOST_SQUARES = 600
/** Steps of the R2 sequence, the golden ratio of two dimensions. */
const COLUMN_STEP = 0.7549
const ROW_STEP = 0.5698

interface CrowdProps {
  people: number
  newPeople: number
  /** The stop at which the new people are coloured, or null when none is about them. */
  newAt: number | null
  /** The one person who steps out of the crowd, and the stop at which they do. */
  one: { at: number; photo: ReactNode } | null
}

/** A square for each person, then the new ones, then one of them alone. */
export function Crowd({ people, newPeople, newAt, one }: CrowdProps) {
  const [ref, { width, height }] = useSize<HTMLDivElement>()
  const step = useStageStep()
  const count = Math.min(people, MOST_SQUARES)
  // A few new people among thousands still get a square.
  const colored = newPeople === 0 ? 0 : Math.max(1, Math.round((newPeople * count) / people))
  const distance = squareStep(count, width, height)
  const columns = Math.max(1, Math.floor(width / distance + 0.001))
  // Taking the squares in this order spreads the new people evenly over the rows and columns.
  const order = Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / columns)
    return ((index % columns) * COLUMN_STEP + row * ROW_STEP) % 1
  })
  const ranked = order.map((_, index) => index).sort((a, b) => order[a] - order[b])
  const isNew = new Set(ranked.slice(0, colored))
  const alone = one === null ? -1 : (ranked.at(-1) ?? -1)
  const square = distance * 0.86
  const large = Math.min(width * 0.72, height * 0.8)
  const place = (index: number) => ({
    left: (index % columns) * distance,
    top: Math.floor(index / columns) * distance,
  })

  const aloneStyle = () => {
    const { left, top } = place(alone)
    const x = (width - large) / 2
    const y = (height - large) / 2
    return {
      left: x,
      top: y,
      width: large,
      height: large,
      fontSize: large * 0.4,
      '--x': `${left - x}px`,
      '--y': `${top - y}px`,
      '--scale': square / large,
    } as CSSProperties
  }

  return (
    <div ref={ref} className={`crowd ${phase(step, newAt, one?.at ?? null)}`}>
      {width > 0 && height > 0 && (
        <>
          {order.map(
            (delay, index) =>
              index !== alone && (
                <i
                  key={index}
                  className={isNew.has(index) ? 'new' : undefined}
                  style={
                    { ...place(index), width: square, height: square, '--delay': delay } as CSSProperties
                  }
                />
              ),
          )}
          {alone >= 0 && (
            <div className="crowd-one" style={aloneStyle()}>
              {one?.photo}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function phase(step: number, newAt: number | null, oneAt: number | null): string {
  if (step === -1) return 'crowd--empty'
  if (step === oneAt) return 'crowd--parted'
  return step === newAt ? 'crowd--sorted' : 'crowd--gathered'
}

/** The largest distance between squares at which all of them fit. */
function squareStep(count: number, width: number, height: number): number {
  if (width === 0 || height === 0) return 1
  let columns = 1
  while (Math.ceil(count / columns) * (width / columns) > height) columns++
  return width / columns
}
