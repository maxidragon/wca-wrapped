import { Face } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { Row, Rows } from '../page/Rows.tsx'
import { day } from '../text/dates.ts'
import { list, times } from '../text/words.ts'
import type { Beat } from '../timer/beat.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { Pair } from './Pair.tsx'

type Delegations = NonNullable<Wrapped['delegated']>

/** The competitions the person was a Delegate of, and with whom. */
export function Delegated({ wrapped }: { wrapped: Wrapped }) {
  const { delegated, person } = wrapped
  if (!delegated) return null
  const { competitions, with: others } = delegated
  const count = competitions.length
  const beat: Beat = {
    value: String(count),
    label: count === 1 ? 'competition delegated' : 'competitions delegated',
  }
  const start = wrapped.competitions.length > 0 ? 'And ' : ''
  const [closest, ...rest] = others
  return (
    <>
      <Intro
        color="green"
        beats={[{ text: capital(`${start}${times(count)} you were there as the Delegate`), ...beat }]}
      />
      <Face color="green" beat={beat}>
        <h2>{heading(delegated)}</h2>
        {closest && <Pair people={[person, closest]} />}
        {rest.length > 0 && (
          <>
            <h3>Other co-Delegates</h3>
            <Rows>
              {rest.map(({ id, name, competitions }) => (
                <Row key={id} label={name} value={competitions} />
              ))}
            </Rows>
          </>
        )}
        <h3>Where</h3>
        <Rows>
          {competitions.map(({ id, name, city, start, with: names }) => (
            <Row key={id} label={city} value={day(start)}>
              {name}.{names.length > 0 && ` With ${list(names)}.`}
            </Row>
          ))}
        </Rows>
      </Face>
    </>
  )
}

function heading({ competitions, with: [closest] }: Delegations): string {
  const count = competitions.length
  if (!closest) return `Delegated ${times(count)}`
  if (count === 1) return `Delegated once, with ${closest.name}`
  const shared = closest.competitions === count ? 'all' : closest.competitions
  return `${count} delegated, ${shared} with ${closest.name}`
}

function capital(sentence: string): string {
  return sentence[0].toUpperCase() + sentence.slice(1)
}
