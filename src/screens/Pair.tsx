import { PersonPhoto } from '../page/PersonPhoto.tsx'
import './pair.css'

interface PairProps {
  people: [{ id: string; name: string }, { id: string; name: string }]
  /** A number under each of the two. */
  score?: [number, number] | null
}

/** Two people side by side, the first of whom is the reader. */
export function Pair({ people, score = null }: PairProps) {
  return (
    <div className="pair" aria-hidden="true">
      {people.map(({ id, name }, index) => (
        <figure key={id}>
          <PersonPhoto id={id} name={name} />
          <figcaption>
            {name}
            {score && <b>{score[index]}</b>}
          </figcaption>
        </figure>
      ))}
    </div>
  )
}
