import { PersonPhoto } from '../page/PersonPhoto.tsx'
import { useReveal } from '../page/reveal.ts'
import './pair.css'

interface PairProps {
  people: [{ id: string; name: string }, { id: string; name: string }]
  /** A number under each of the two. */
  score?: [number, number] | null
}

/** Two people side by side, who come in from the two sides. */
export function Pair({ people, score = null }: PairProps) {
  const [ref, unseen] = useReveal<HTMLDivElement>()
  return (
    <div ref={ref} className={`pair ${unseen}`}>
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
