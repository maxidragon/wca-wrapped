import { Face, Reveal } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { number, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { Pair } from './Pair.tsx'

type Met = NonNullable<Wrapped['people']>
type Companion = Met['together'][number]

/** Fewer rounds than this say nothing about who is ahead. */
const FEWEST_ROUNDS = 10

export function People({ wrapped }: { wrapped: Wrapped }) {
  const { people, person, competitions } = wrapped
  if (!people) return null
  // In a first year everybody is new, which says nothing.
  const newPeople = wrapped.first_year ? 0 : people.new
  // Somebody met once is no more than everybody else.
  const companion = people.together.find((other) => other.competitions > 1) ?? null
  const hardest = people.hardest && (
    <p className="lead">
      {people.hardest.name} was the hardest to beat, ahead of you in{' '}
      {people.hardest.behind === people.hardest.rounds ? 'all' : `${people.hardest.behind} of`}{' '}
      {people.hardest.rounds} rounds.
    </p>
  )
  const met = people.met === 1 ? 'person' : 'people'
  return (
    <>
      <Face color="blue" beat={{ value: String(people.met), label: `${met} met` }}>
        <Reveal>
          <Figure value={number(people.met)}>{met} you met at competitions</Figure>
        </Reveal>
        {newPeople > 0 && (
          <Reveal>
            <Figure as="p" accent value={number(newPeople)}>
              of them for the first time
            </Figure>
          </Reveal>
        )}
        <div className="face-end">
          {!companion && hardest}
          <p>Everyone with a result at one of your competitions.</p>
        </div>
      </Face>
      {companion && (
        <Face
          color="blue"
          beat={{
            value: String(companion.competitions),
            label: `competitions with ${companion.name}`,
          }}
        >
          <h2>{metOften(companion, competitions.length)}</h2>
          <Together companion={companion} person={person} />
          {hardest && people.hardest?.id !== companion.id && (
            <div className="face-end">{hardest}</div>
          )}
        </Face>
      )}
    </>
  )
}

function metOften({ name, competitions }: Companion, all: number): string {
  if (competitions === all) return `You met ${name} at every competition`
  return `You met ${name} ${times(competitions)}`
}

interface TogetherProps {
  companion: Companion
  person: { id: string; name: string }
}

function Together({ companion, person }: TogetherProps) {
  const { rounds, ahead, behind, podiums } = companion
  const enough = rounds >= FEWEST_ROUNDS
  return (
    <>
      <Pair people={[person, companion]} score={enough ? [ahead, behind] : null} />
      {(enough || podiums > 0) && (
        <p className="lead">
          {enough &&
            `You finished ahead in ${number(ahead)} of the ${number(rounds)} rounds you both did.`}{' '}
          {podiums > 0 && `You shared a podium ${times(podiums)}.`}
        </p>
      )}
    </>
  )
}
