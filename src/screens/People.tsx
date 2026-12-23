import { Crowd } from '../page/Crowd.tsx'
import { Face } from '../page/Face.tsx'
import { Intro, type IntroBeat } from '../page/Intro.tsx'
import { number, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { Pair } from './Pair.tsx'
import { RoundTiles } from './RoundTiles.tsx'

type Met = NonNullable<Wrapped['people']>
type Companion = Met['together'][number]
type Rival = NonNullable<Met['hardest']>
type Person = Wrapped['person']

/** Fewer rounds than this say nothing about who is ahead. */
const FEWEST_ROUNDS = 10

export function People({ wrapped }: { wrapped: Wrapped }) {
  const { people, person, competitions } = wrapped
  if (!people) return null
  // In a first year everybody is new, which says nothing.
  const newPeople = wrapped.first_year ? 0 : people.new
  // Somebody met once is no more than everybody else.
  const companion = people.together.find((other) => other.competitions > 1) ?? null
  const { hardest } = people
  return (
    <>
      <Intro color="blue" beats={crowdBeats(people.met, newPeople)}>
        <Crowd count={people.met} marked={newPeople} />
      </Intro>
      {companion && (
        <Together companion={companion} person={person} competitions={competitions.length} />
      )}
      {hardest && hardest.id !== companion?.id && <Nemesis rival={hardest} person={person} />}
    </>
  )
}

function crowdBeats(met: number, newPeople: number): IntroBeat[] {
  const people = met === 1 ? 'person' : 'people'
  const everybody = {
    text: `You shared your comps with ${number(met)} ${people}`,
    value: String(met),
    label: `${people} at your comps`,
  }
  if (newPeople === 0) return [everybody]
  return [
    everybody,
    {
      text: newPeople === 1 ? 'One of them was a new face' : `${number(newPeople)} were new faces`,
      value: String(newPeople),
      label: newPeople === 1 ? 'new face' : 'new faces',
    },
  ]
}

interface TogetherProps {
  companion: Companion
  person: Person
  /** All of the person's year. */
  competitions: number
}

function Together({ companion, person, competitions }: TogetherProps) {
  const { name, rounds, ahead, behind, podiums } = companion
  const enough = rounds >= FEWEST_ROUNDS
  return (
    <Face
      color="blue"
      beat={{ value: String(companion.competitions), label: `comps with ${name}` }}
    >
      <h2>
        {companion.competitions === competitions
          ? `${name} was at every one of your comps`
          : `${name} was at ${companion.competitions} of your ${competitions} comps`}
      </h2>
      <Pair people={[person, companion]} score={enough ? [ahead, behind] : null} />
      {(enough || podiums > 0) && (
        <div className="face-end">
          {enough && (
            <p className="lead">
              {number(rounds)} rounds against each other. {standing(companion)}
            </p>
          )}
          {podiums > 0 && (
            <p className="lead">You were on the podium together {times(podiums)}.</p>
          )}
        </div>
      )}
    </Face>
  )
}

function standing({ ahead, behind }: Companion): string {
  if (ahead === behind) return 'It’s a tie.'
  return ahead > behind ? 'You’re winning.' : 'They’re winning.'
}

function Nemesis({ rival, person }: { rival: Rival; person: Person }) {
  const { name, rounds, behind } = rival
  const others = rounds - behind
  return (
    <Face color="blue" beat={{ value: String(behind), label: `rounds lost to ${name}` }}>
      <h2>
        {others === 0
          ? `${name} beat you in all ${rounds} rounds`
          : `${name} beat you in ${behind} of ${rounds} rounds`}
      </h2>
      <Pair people={[person, rival]} />
      <RoundTiles rounds={rounds} lost={behind} />
      <p className="lead face-end">{consolation(others)}</p>
    </Face>
  )
}

function consolation(others: number): string {
  if (others === 0) return 'Maybe next year.'
  return others === 1 ? 'But not in the other one.' : `But not in the other ${others}.`
}
