import { Face, Reveal } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { Intro } from '../page/Intro.tsx'
import { Swap } from '../page/Swap.tsx'
import { monthOf, MONTH_NAMES } from '../text/dates.ts'
import { shortEventName } from '../text/events.ts'
import { formatGap, formatLimit, formatResult, resultName, type ResultType } from '../text/result.ts'
import { noun, number, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'
import { improvements, type Improvement } from '../wrapped/improvements.ts'
import './records.css'

/** Fewer competitions in a row than this are no streak. */
const SHORTEST_RUN = 3
const MOST_SHOWN = 3

export function Records({ wrapped }: { wrapped: Wrapped }) {
  const { records, competitions, events, totals, year } = wrapped
  const improved = improvements(wrapped)
  const opening = openingSingle(wrapped)
  const { count, run } = records
  const label = noun(count, 'personal record')
  const others = improved.filter(({ event }) => event !== opening?.event)
  // A year in which every result is the first has nothing to compare them with.
  const rows = improved.length > 0 ? others : firstResults(wrapped)
  return (
    <>
      {opening && <SingleIntro single={opening} year={year} />}
      <Face color="green" beat={{ value: String(count), label }}>
        {count > 0 ? (
          <Figure value={number(count)}>{label}</Figure>
        ) : (
          <h2>No personal records this year</h2>
        )}
        {count === 0 && (
          <p className="lead">
            You did {plural(totals.solves, 'solve')} in {plural(events.length, 'event')}.
          </p>
        )}
        {run && run.last - run.first + 1 >= SHORTEST_RUN && (
          <p className="lead">
            You set at least one at {run.last - run.first + 1} competitions in a row, from{' '}
            {placeAndMonth(competitions[run.first])} to {placeAndMonth(competitions[run.last])}.
          </p>
        )}
        {rows.length > 0 && (
          <Reveal end>
            <h3>{rowsHeading(opening !== null, improved.length > 0)}</h3>
            <ul className="faster">
              {rows.slice(0, MOST_SHOWN).map(({ event, type, before, now }) => (
                <li key={event}>
                  <span>
                    {resultName(event, type)}
                    {before !== null && <small>was {formatResult(event, type, before)}</small>}
                  </span>
                  <b>{formatResult(event, type, now)}</b>
                </li>
              ))}
            </ul>
          </Reveal>
        )}
      </Face>
    </>
  )
}

/** The single to open with: of the event solved most, or of the one that got the most faster. */
function openingSingle({ best, records }: Wrapped): Improvement | null {
  const singles = improvements({ records: withoutAverages(records) })
  return singles.find(({ event }) => event === best?.event) ?? singles.at(0) ?? null
}

interface Row {
  event: string
  type: ResultType
  before: number | null
  now: number
}

function firstResults({ records }: Wrapped): Row[] {
  return records.events.flatMap(({ event, single }) =>
    single?.before === null ? [{ event, type: 'single', before: null, now: single.now }] : [],
  )
}

function rowsHeading(opened: boolean, improved: boolean): string {
  if (!improved) return 'Your first results'
  return opened ? 'You also got faster in' : 'You got faster in'
}

function withoutAverages(records: Wrapped['records']): Wrapped['records'] {
  return { ...records, events: records.events.map((event) => ({ ...event, average: null })) }
}

function SingleIntro({ single, year }: { single: Improvement; year: number }) {
  const { event, before, now, barrier } = single
  const name = shortEventName(event)
  const from = formatResult(event, 'single', before)
  const to = formatResult(event, 'single', now)
  return (
    <Intro
      color="green"
      beats={[
        {
          text: `Your best ${name} single at the start of ${year}`,
          value: from,
          label: 'before the first competition',
        },
        {
          text:
            barrier === null
              ? `Now it’s ${fasterBy(single)}`
              : `This year you got it under ${formatLimit(barrier)}`,
          value: to,
          label: `best ${name} single`,
        },
      ]}
    >
      <Swap before={from} after={to} />
    </Intro>
  )
}

function fasterBy({ event, before, now }: Improvement): string {
  if (event === '333fm') return `${plural(before - now, 'move')} shorter`
  const { value, unit } = formatGap(event, before - now)
  return `${value} ${unit} faster`
}

function placeAndMonth({ city, start }: Wrapped['competitions'][number]): string {
  return `${city} in ${MONTH_NAMES[monthOf(start)]}`
}
