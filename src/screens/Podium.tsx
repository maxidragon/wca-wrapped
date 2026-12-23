import './podium.css'

export interface Finisher {
  id: string
  name: string
  place: number
  result?: string
}

interface PodiumProps {
  /** Everybody on it; a shared place makes it two to four people. */
  top: Finisher[]
  /** Whose blocks stand out. */
  marked?: string[]
  /** Somebody who missed it and stands next to it, from the second sentence on. */
  beside?: Finisher
}

/** The people on a podium, and the one who missed it on the floor. */
export function Podium({ top, marked = [], beside }: PodiumProps) {
  return (
    <ol className="podium" aria-hidden="true">
      {top.map((finisher) => (
        <Block
          key={finisher.id}
          finisher={finisher}
          className={`podium-${finisher.place}${marked.includes(finisher.id) ? ' podium-marked' : ''}`}
        />
      ))}
      {beside && <Block finisher={beside} className="podium-beside" />}
    </ol>
  )
}

function Block({ finisher, className }: { finisher: Finisher; className: string }) {
  const { name, result, place } = finisher
  return (
    <li className={className}>
      <span>{name}</span>
      {result !== undefined && <span>{result}</span>}
      <b>{place}</b>
    </li>
  )
}
