import { useEffect, useRef, useState } from 'react'
import { Face } from '../page/Face.tsx'
import { Intro } from '../page/Intro.tsx'
import { Row, Rows } from '../page/Rows.tsx'
import { Swap } from '../page/Swap.tsx'
import { fullDate } from '../text/dates.ts'
import { averageName, eventName, shortEventName } from '../text/events.ts'
import { formatResult } from '../text/result.ts'
import { countryInText, number, ordinal, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'

type Result = Wrapped['ranks']['results'][number]
type Rank = Result['world']
type Competitions = Wrapped['competitions']

const ROWS_AT_FIRST = 6

export function Ranks({ wrapped }: { wrapped: Wrapped }) {
  const { ranks, competitions, person } = wrapped
  const { results, week, world_records: records } = ranks
  if (results.length === 0) return <OnlyWorldRecords wrapped={wrapped} />

  // Somebody ranked for the first time has nothing to compare with.
  const headline = results.find(({ world }) => world.before !== null) ?? results[0]
  const { before, now } = headline.world
  const result = resultName(headline, shortEventName)
  const someFell = results.some(({ world }) => world.before !== null && world.now > world.before)
  return (
    <>
      {before !== null && (
        <Intro
          color="yellow"
          beats={[
            {
              text: 'Meanwhile, the rest of the world was practising too',
              value: String(before),
              label: 'world rank when the year began',
            },
          ]}
        >
          <Swap before={number(before)} />
        </Intro>
      )}
      <Face color="yellow" beat={{ value: String(now), label: `world rank, ${result}` }}>
        <h2>
          {rankHeading(headline.world)} in {result}
        </h2>
        <p>
          World rank, {before === null ? 'now' : 'end of last year and now'}.
          {someFell && ' A rank can fall without a slower time: others got faster.'}
        </p>
        <RankRows results={results} country={person.country} />
        {week && (
          <>
            <h3>{weekHeading(person.country)}</h3>
            <p>{weekText(week, competitions, person.country)}</p>
          </>
        )}
        {records.length > 0 && (
          <>
            <h3>{recordsHeading(records.length)}</h3>
            <WorldRecords wrapped={wrapped} />
          </>
        )}
      </Face>
    </>
  )
}

/** Without one successful solve there is no rank, but there can still be a record seen. */
function OnlyWorldRecords({ wrapped }: { wrapped: Wrapped }) {
  const count = wrapped.ranks.world_records.length
  if (count === 0) return null
  return (
    <Face
      color="yellow"
      beat={{ value: String(count), label: count === 1 ? 'world record seen' : 'world records seen' }}
    >
      <h2>{recordsHeading(count)}</h2>
      <WorldRecords wrapped={wrapped} />
    </Face>
  )
}

function rankHeading({ before, now }: Rank): string {
  if (before === null) return `${ordinal(now)} in the world`
  if (before === now) return `Still ${ordinal(now)} in the world`
  return `${now < before ? 'Up' : 'Down'} ${plural(Math.abs(before - now), 'place')} in the world`
}

function RankRows({ results, country }: { results: Result[]; country: string }) {
  const [all, setAll] = useState(false)
  const firstAdded = useRef<HTMLLIElement>(null)
  useEffect(() => {
    // The button that had the focus is gone.
    if (all) firstAdded.current?.focus({ preventScroll: true })
  }, [all])
  const shown = all ? results : results.slice(0, ROWS_AT_FIRST)
  return (
    <>
      <Rows>
        {shown.map((result, index) => (
          <Row
            key={`${result.event} ${result.type}`}
            label={resultName(result, eventName)}
            value={change(result.world)}
            ref={index === ROWS_AT_FIRST ? firstAdded : undefined}
          >
            {result.world.before === null && 'First result. '}
            {country} {change(result.country)}
          </Row>
        ))}
      </Rows>
      {!all && results.length > ROWS_AT_FIRST && (
        <button type="button" className="show-all" onClick={() => setAll(true)}>
          Show all {results.length}
        </button>
      )}
    </>
  )
}

function resultName({ event, type }: Result, name: (event: string) => string): string {
  return `${name(event)} ${type === 'single' ? 'single' : averageName(event).toLowerCase()}`
}

function change({ before, now }: Rank): string {
  return before === null || before === now ? number(now) : `${number(before)} → ${number(now)}`
}

function weekHeading(country: string): string {
  return `Fastest from ${countryInText(country)} that week`
}

function weekText(
  { competition, event, value }: NonNullable<Wrapped['ranks']['week']>,
  competitions: Competitions,
  country: string,
): string {
  const { city, start } = competitions[competition]
  return `${eventName(event)}, ${formatResult(event, 'single', value)} in ${city}, ${fullDate(start)}. Nobody else from ${countryInText(country)} had a faster official single from Monday to Sunday.`
}

function recordsHeading(count: number): string {
  return count === 1 ? 'There for a world record' : `There for ${count} world records`
}

function WorldRecords({ wrapped: { ranks, competitions } }: { wrapped: Wrapped }) {
  return ranks.world_records.map(({ competition, event, type, value, name }) => {
    const { name: at, start } = competitions[competition]
    const kind = type === 'single' ? 'single' : averageName(event).toLowerCase()
    return (
      <p key={`${competition} ${event} ${type} ${value} ${name}`}>
        {eventName(event)} {kind}, {formatResult(event, type, value)} by {name}, {at},{' '}
        {fullDate(start)}.
      </p>
    )
  })
}
