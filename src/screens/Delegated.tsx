import { Face } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { list, noun, number, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { Pair } from './Pair.tsx'

type Delegations = NonNullable<Wrapped['delegated']>

/** More names than this are a list. */
const MOST_NAMES = 3

/** The competitions the person was a Delegate of, and with whom. */
export function Delegated({ wrapped }: { wrapped: Wrapped }) {
  const { delegated, person } = wrapped
  if (!delegated) return null
  const count = delegated.competitions.length
  const label = noun(count, 'comp')
  const [closest, ...others] = delegated.with
  return (
    <Face color="green" beat={{ value: String(count), label: `${label} delegated` }}>
      <Figure value={number(count)}>{label} you delegated</Figure>
      {closest && (
        <>
          <Pair people={[person, closest]} />
          <p className="lead">
            {withClosest(delegated)}
            {others.length > 0 && ` You also worked with ${names(others.map(({ name }) => name))}.`}
          </p>
        </>
      )}
    </Face>
  )
}

function withClosest({ competitions, with: [{ name, competitions: shared }] }: Delegations): string {
  if (competitions.length === 1) return `${name} delegated it with you.`
  if (shared === competitions.length) return `${name} was there with you every time.`
  return `${name} was there with you for ${number(shared)} of them.`
}

function names(all: string[]): string {
  // One more name takes no more room than "1 other".
  if (all.length <= MOST_NAMES + 1) return list(all)
  return list([...all.slice(0, MOST_NAMES), plural(all.length - MOST_NAMES, 'other')])
}
