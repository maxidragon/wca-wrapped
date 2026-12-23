import { Reveal } from '../page/Face.tsx'
import { formatResult } from '../text/result.ts'
import './podium.css'

interface Finisher {
  id: string
  name: string
  place: number
  average: number
}

interface PodiumProps {
  event: string
  /** The first, the second and the third. */
  top: Finisher[]
  /** The one who stands next to it. */
  beside: Finisher
}

/** Three people on a podium, and the one who missed it on the floor. */
export function Podium({ event, top, beside }: PodiumProps) {
  return (
    <Reveal>
      <ol className="podium">
        {[...top, beside].map((finisher) => (
          <li
            key={finisher.id}
            className={finisher === beside ? 'podium-beside' : `podium-${finisher.place}`}
          >
            <span>{finisher.name}</span>
            <span>{formatResult(event, 'average', finisher.average)}</span>
            <b>{finisher.place}</b>
          </li>
        ))}
      </ol>
    </Reveal>
  )
}
