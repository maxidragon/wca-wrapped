import { Face, Reveal } from '../page/Face.tsx'
import { Figure } from '../page/Figure.tsx'
import { Intro } from '../page/Intro.tsx'
import { Swap } from '../page/Swap.tsx'
import { day } from '../text/dates.ts'
import { shortEventName } from '../text/events.ts'
import { formatResult, resultName } from '../text/result.ts'
import { countryInText, number, ordinal, plural } from '../text/words.ts'
import type { Wrapped } from '../wrapped/format.ts'

type Result = Wrapped['ranks']['results'][number]

/** More world records than this are a list. */
const MOST_RECORDS = 3

export function Ranks({ wrapped }: { wrapped: Wrapped }) {
  const { ranks, competitions, person } = wrapped
  const { week, world_records: records } = ranks
  const result = headline(ranks.results)
  const country = countryInText(person.country)
  return (
    <>
      {result && <RankIntro result={result} country={country} year={wrapped.year} />}
      {week && (
        <Face
          color="yellow"
          beat={{
            value: formatResult(week.event, 'single', week.value),
            label: `${shortEventName(week.event)} single, ${competitions[week.competition].city}`,
          }}
        >
          <Reveal>
            <Figure value={formatResult(week.event, 'single', week.value)}>
              the fastest {shortEventName(week.event)} single from {country} that week
            </Figure>
          </Reveal>
          <p className="lead">
            {competitions[week.competition].name}, {day(competitions[week.competition].start)}.
          </p>
          {records.length > 0 && (
            <Reveal end>
              <h3>{recordsHeading(records.length)}</h3>
              <WorldRecords wrapped={wrapped} />
            </Reveal>
          )}
        </Face>
      )}
      {!week && records.length > 0 && (
        <Face
          color="yellow"
          beat={{
            value: String(records.length),
            label: records.length === 1 ? 'world record seen' : 'world records seen',
          }}
        >
          <h2>{recordsHeading(records.length)}</h2>
          <WorldRecords wrapped={wrapped} />
        </Face>
      )}
    </>
  )
}

/** The largest climb, as a share of the old rank. In a year without one, the best rank there is. */
function headline(results: Result[]): Result | null {
  const share = ({ world: { before, now } }: Result) => (before === null ? 1 : now / before)
  const [climbed] = results.filter((result) => share(result) < 1).sort((a, b) => share(a) - share(b))
  return climbed ?? [...results].sort((a, b) => a.world.now - b.world.now).at(0) ?? null
}

interface RankIntroProps {
  result: Result
  /** As a sentence names it. */
  country: string
  year: number
}

function RankIntro({ result, country, year }: RankIntroProps) {
  const name = resultName(result.event, result.type)
  const { before, now } = result.world
  const label = `world rank, ${name}`
  if (before === null || before <= now) {
    return (
      <Intro
        color="yellow"
        beats={[
          {
            text: `Your world rank in ${name}`,
            note: `In ${country} you’re ${ordinal(result.country.now)}.`,
            value: String(now),
            label,
          },
        ]}
      >
        <Swap before={number(now)} />
      </Intro>
    )
  }
  return (
    <Intro
      color="yellow"
      beats={[
        {
          text: `Your world rank in ${name} at the end of ${year - 1}`,
          value: String(before),
          label: `world rank in ${year - 1}`,
        },
        {
          text: `You’ve moved up ${plural(before - now, 'place')}`,
          note: inCountry(result.country, country),
          value: String(now),
          label,
        },
      ]}
    >
      <Swap before={number(before)} after={number(now)} />
    </Intro>
  )
}

function inCountry({ before, now }: Result['country'], country: string): string {
  const rank = `In ${country} you’re ${ordinal(now)}`
  return before !== null && now < before ? `${rank}, up from ${ordinal(before)}.` : `${rank}.`
}

function recordsHeading(count: number): string {
  return count === 1 ? 'You saw a world record' : `You saw ${count} world records`
}

function WorldRecords({ wrapped: { ranks, competitions } }: { wrapped: Wrapped }) {
  return ranks.world_records
    .slice(0, MOST_RECORDS)
    .map(({ competition, event, type, value, name }) => (
      <p className="lead" key={`${competition} ${event} ${type} ${value} ${name}`}>
        {name} set the {resultName(event, type)} record of {formatResult(event, type, value)} at{' '}
        {competitions[competition].name}.
      </p>
    ))
}
