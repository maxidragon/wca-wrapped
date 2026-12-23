import type { CSSProperties } from 'react'
import { Crowd } from '../page/Crowd.tsx'
import { Face } from '../page/Face.tsx'
import { Intro, type IntroBeat } from '../page/Intro.tsx'
import { PersonPhoto } from '../page/PersonPhoto.tsx'
import { useReveal } from '../page/reveal.ts'
import { number, peopleCount, plural, times } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { Pair } from './Pair.tsx'
import './people.css'

type Met = NonNullable<Wrapped['people']>
type Companion = Met['together'][number]

/** Fewer people than this are not a lot of them. */
const FEWEST_FOR_A_LOT = 50

/** Fewer rounds than this say nothing about who is ahead. */
const FEWEST_ROUNDS = 10

export function People({ wrapped }: { wrapped: Wrapped }) {
  const { people, person, competitions } = wrapped
  if (!people) return null
  const top = people.together.at(0)
  const metLabel = people.met === 1 ? 'person met' : 'people met'
  // Somebody met once is no more than everybody else.
  const keptMeeting = top !== undefined && top.competitions > 1
  const beats: IntroBeat[] = [
    {
      text:
        people.met >= FEWEST_FOR_A_LOT
          ? 'You met a lot of people at competitions this year'
          : `You met ${peopleCount(people.met)} at competitions this year`,
      note: 'Everyone with a result at the same competition.',
      value: String(people.met),
      label: metLabel,
    },
  ]
  // In a first year everybody is new, which says nothing.
  const newPeople = wrapped.first_year ? 0 : people.new
  if (newPeople > 0) {
    beats.push({
      text: `${number(newPeople)} of them for the first time`,
      value: String(newPeople),
      label: newPeople === 1 ? 'new person' : 'new people',
    })
  }
  if (keptMeeting) {
    beats.push({
      text: 'But there was one you kept running into',
      value: String(top.competitions),
      label: 'competitions together',
    })
  }
  return (
    <>
      <Intro color="blue" beats={beats}>
        <Crowd
          people={people.met}
          newPeople={newPeople}
          newAt={newPeople > 0 ? 1 : null}
          one={
            keptMeeting
              ? { at: beats.length - 1, photo: <PersonPhoto id={top.id} name={top.name} /> }
              : null
          }
        />
      </Intro>
      <Face
        color="blue"
        beat={
          top
            ? { value: String(top.competitions), label: `${top.competitions === 1 ? 'competition' : 'competitions'} with ${top.name}` }
            : { value: String(people.met), label: metLabel }
        }
      >
        {top ? (
          <>
            <h2>{wasAt(top, competitions.length)}</h2>
            <Pair people={[person, top]} />
            <Duel companion={top} />
            <h3>Most competitions together</h3>
            <Together people={people.together} />
          </>
        ) : (
          <h2>You met {peopleCount(people.met)}</h2>
        )}
        {people.hardest && (
          <>
            <h3>Hardest to beat: {people.hardest.name}</h3>
            <p>
              Ahead of you in {people.hardest.behind} of {plural(people.hardest.rounds, 'shared round')}.
            </p>
          </>
        )}
      </Face>
    </>
  )
}

function wasAt({ name, competitions }: Companion, all: number): string {
  if (all === 1) return `${name} was at your only competition`
  if (competitions === all) return `${name} was at all ${all} of your competitions`
  return `${name} was at ${competitions} of your ${all}`
}

function Duel({ companion: { name, rounds, ahead, behind, podiums } }: { companion: Companion }) {
  return (
    <>
      {rounds >= FEWEST_ROUNDS && (
        <>
          <h3>{rounds} rounds against each other</h3>
          <DuelSide who="You" count={ahead} won />
          <DuelSide who={name} count={behind} />
        </>
      )}
      {podiums > 0 && <p className="lead">On the same podium {times(podiums)}.</p>}
    </>
  )
}

interface DuelSideProps {
  who: string
  count: number
  won?: boolean
}

function DuelSide({ who, count, won = false }: DuelSideProps) {
  const [ref, unseen] = useReveal<HTMLDivElement>()
  return (
    <>
      <div className="duel-side">
        <span>{who} ahead</span>
        <b>{count}</b>
      </div>
      <div ref={ref} className={`duel ${unseen}`} aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <i
            key={index}
            className={won ? 'won' : undefined}
            style={{ '--order': index } as CSSProperties}
          />
        ))}
      </div>
    </>
  )
}

function Together({ people }: { people: Companion[] }) {
  const [ref, unseen] = useReveal<HTMLOListElement>()
  return (
    <ol ref={ref} className={`together ${unseen}`}>
      {people.map(({ id, name, competitions, rounds, ahead }, index) => (
        <li key={id} style={{ '--order': index } as CSSProperties}>
          <PersonPhoto id={id} name={name} />
          <span>
            {name}
            <small>
              {rounds > 0
                ? `${plural(rounds, 'shared round')}, you ahead in ${ahead}`
                : 'Never in the same round'}
            </small>
          </span>
          <b>{competitions}</b>
        </li>
      ))}
    </ol>
  )
}
